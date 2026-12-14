import logging

from django.http import StreamingHttpResponse
from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from conversations.models import Conversation, Message
from .decorators import ai_rate_limit
from .services import (
    SYSTEM_PROMPT,
    WRITE_MODES,
    ProviderError,
    build_write_prompt,
    chat_completion,
    chat_messages,
    generate_response,
    get_provider,
    stream_chat,
)

logger = logging.getLogger(__name__)

MAX_CONTEXT_MESSAGES = 20
MAX_PROMPT_LENGTH = 8000


def _get_conversation(request, conversation_id, prompt):
    """Return an existing conversation owned by the user, or create one."""
    conversation = None
    if conversation_id:
        conversation = Conversation.objects.filter(
            id=conversation_id, user=request.user
        ).first()
    if conversation is None:
        conversation = Conversation.objects.create(
            user=request.user, title=prompt[:60]
        )
    return conversation


def _build_history(conversation):
    """Last N messages as provider-ready dicts (oldest first)."""
    history = list(
        conversation.messages.order_by('-created_at')[:MAX_CONTEXT_MESSAGES]
    )
    return [
        {
            'role': m.role if m.role != 'system' else 'user',
            'content': m.content,
        }
        for m in reversed(history)
    ]


def _provider_messages(conversation):
    """History wrapped with the system prompt (providers extract it)."""
    return [{'role': 'system', 'content': SYSTEM_PROMPT}] + _build_history(conversation)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
@ai_rate_limit('chat')
def chat(request):
    """
    Send a prompt to the AI and get a response.

    Request body: {"prompt": "...", "conversation_id": <optional int>}
    Includes recent conversation history as context when available.
    """
    prompt = request.data.get('prompt', '').strip()
    if not prompt:
        return Response({'error': 'prompt is required'}, status=400)
    if len(prompt) > MAX_PROMPT_LENGTH:
        return Response(
            {'error': f'prompt too long (max {MAX_PROMPT_LENGTH} chars)'},
            status=400,
        )

    conversation = _get_conversation(request, request.data.get('conversation_id'), prompt)
    Message.objects.create(conversation=conversation, role='user', content=prompt)

    provider = get_provider()
    if provider == 'none':
        reply = generate_response(prompt)
    else:
        try:
            reply = chat_messages(_provider_messages(conversation))
        except ProviderError as exc:
            logger.warning('AI provider error in chat: %s', exc)
            reply = str(exc)
        except Exception:
            logger.exception('AI provider call failed')
            reply = 'Sorry — the AI provider request failed. Please try again.'

    message = Message.objects.create(
        conversation=conversation, role='assistant', content=reply
    )

    return Response({
        'conversation_id': conversation.id,
        'message': {
            'id': message.id,
            'role': message.role,
            'content': message.content,
        },
    })


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
@ai_rate_limit('chat_stream')
def chat_stream(request):
    """
    Streaming variant of /api/ai/chat/.

    Requires an existing conversation_id (create one first via
    POST /api/conversations/). Streams raw text chunks; the completed
    assistant message is saved to the DB when the stream finishes.

    Errors before streaming starts return normal JSON error responses.
    """
    prompt = request.data.get('prompt', '').strip()
    conversation_id = request.data.get('conversation_id')
    if not prompt:
        return Response({'error': 'prompt is required'}, status=400)
    if len(prompt) > MAX_PROMPT_LENGTH:
        return Response(
            {'error': f'prompt too long (max {MAX_PROMPT_LENGTH} chars)'},
            status=400,
        )
    if not conversation_id:
        return Response(
            {'error': 'conversation_id is required for streaming'},
            status=400,
        )

    conversation = Conversation.objects.filter(
        id=conversation_id, user=request.user
    ).first()
    if conversation is None:
        return Response({'error': 'conversation not found'}, status=404)

    provider = get_provider()
    if provider == 'none':
        return Response(
            {'error': 'No AI provider configured. Set GEMINI_API_KEY or ANTHROPIC_API_KEY.'},
            status=503,
        )

    Message.objects.create(conversation=conversation, role='user', content=prompt)
    messages = _provider_messages(conversation)
    user_id = request.user.id

    def event_stream():
        full_text = []
        try:
            for chunk in stream_chat(messages):
                full_text.append(chunk)
                yield chunk
        except Exception:
            logger.exception('AI stream failed')
            yield '\n\n[Error: AI provider request failed.]'

        # Persist the completed assistant message once streaming ends
        content = ''.join(full_text)
        if content:
            Message.objects.create(
                conversation_id=conversation.id,
                role='assistant',
                content=content,
            )

    response = StreamingHttpResponse(
        event_stream(), content_type='text/plain; charset=utf-8'
    )
    response['Cache-Control'] = 'no-cache'
    response['X-Accel-Buffering'] = 'no'  # hint for proxies not to buffer
    return response


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
@ai_rate_limit('write')
def write(request):
    """
    Structured writing assistant.

    Request body: {"mode": "email|content|caption|message", "fields": {...}}
    """
    mode = request.data.get('mode', '')
    fields = request.data.get('fields', {})
    if mode not in WRITE_MODES:
        return Response(
            {'error': f'mode must be one of: {", ".join(WRITE_MODES)}'},
            status=400,
        )
    if not isinstance(fields, dict):
        return Response({'error': 'fields must be an object'}, status=400)

    provider = get_provider()
    if provider == 'none':
        return Response(
            {'error': 'No AI provider configured. Set GEMINI_API_KEY or ANTHROPIC_API_KEY.'},
            status=503,
        )

    prompt = build_write_prompt(mode, fields)
    try:
        text = chat_completion(prompt)
    except ProviderError as exc:
        logger.warning('write provider error: %s', exc)
        return Response({'error': str(exc)}, status=502)
    except Exception:
        logger.exception('write provider call failed')
        return Response(
            {'error': 'AI provider request failed. Please try again.'},
            status=502,
        )

    return Response({'mode': mode, 'text': text})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
@ai_rate_limit('chat')
def regenerate(request):
    """
    Regenerate the last assistant reply in a conversation.

    Request body: {"conversation_id": <int>}
    Deletes the most recent assistant message and produces a new one.
    """
    conversation_id = request.data.get('conversation_id')
    conversation = Conversation.objects.filter(
        id=conversation_id, user=request.user
    ).first()
    if conversation is None:
        return Response({'error': 'conversation not found'}, status=404)

    last_assistant = (
        conversation.messages.filter(role='assistant')
        .order_by('-created_at').first()
    )
    if last_assistant is None:
        return Response({'error': 'nothing to regenerate'}, status=400)

    # The user prompt that produced it is the latest user message
    last_user = (
        conversation.messages.filter(role='user')
        .order_by('-created_at').first()
    )
    prompt = last_user.content if last_user else ''

    last_assistant.delete()

    provider = get_provider()
    if provider == 'none':
        reply = generate_response(prompt)
    else:
        try:
            reply = chat_messages(_provider_messages(conversation))
        except ProviderError as exc:
            logger.warning('regenerate provider error: %s', exc)
            reply = str(exc)
        except Exception:
            logger.exception('regenerate provider call failed')
            reply = 'Sorry — the AI provider request failed. Please try again.'

    message = Message.objects.create(
        conversation=conversation, role='assistant', content=reply
    )
    return Response({
        'conversation_id': conversation.id,
        'message': {'id': message.id, 'role': 'assistant', 'content': reply},
    })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def provider_status(request):
    """Report which AI provider (if any) is configured."""
    return Response({'provider': get_provider()})
