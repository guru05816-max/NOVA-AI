"""
AI provider abstraction layer.

All calls to external AI providers (Google Gemini, Anthropic) go through
this module so the rest of the app talks to a single interface.
"""

import logging

from django.conf import settings

logger = logging.getLogger(__name__)

# Preferred Gemini models, tried in order. The first one that exists on the
# API project wins — 'gemini-3.8-flash' is preferred, with stable Flash
# fallbacks for free-tier availability.
GEMINI_MODEL_CANDIDATES = [
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
]
DEFAULT_MODEL_GEMINI = 'gemini-3.5-flash-lite'
DEFAULT_MODEL_ANTHROPIC = 'claude-3-5-haiku-latest'
SYSTEM_PROMPT = 'You are NOVA, a helpful AI assistant.'

_gemini_model_cache = None


class ProviderError(Exception):
    """User-safe AI provider failure (never contains secrets)."""


def _friendly_provider_error(exc):
    """Map SDK exceptions to safe, actionable messages."""
    try:
        from google.genai import errors as genai_errors
        if isinstance(exc, genai_errors.APIError):
            code = getattr(exc, 'code', None)
            if code in (401, 403):
                return 'Invalid Gemini API key. Check GEMINI_API_KEY in nova-backend/.env.'
            if code == 429:
                return 'Gemini API quota or rate limit reached. Please wait and retry.'
            if code == 404:
                return 'The configured Gemini model is not available for this API key.'
            return 'Gemini API request failed. Please try again.'
    except ImportError:
        pass
    try:
        import anthropic
        if isinstance(exc, anthropic.AuthenticationError):
            return 'Invalid AI provider API key. Check ANTHROPIC_API_KEY.'
        if isinstance(exc, anthropic.RateLimitError):
            return 'AI provider rate limit reached. Please wait a moment and retry.'
        if isinstance(exc, anthropic.APIConnectionError):
            return 'Could not reach the AI provider. Check your connection and try again.'
        if isinstance(exc, anthropic.APIStatusError):
            return 'The AI provider rejected the request.'
    except ImportError:
        pass
    return 'AI provider request failed. Please try again.'


def get_provider():
    """Return the name of the configured AI provider, or 'none'."""
    if settings.GEMINI_API_KEY:
        return 'gemini'
    if settings.ANTHROPIC_API_KEY:
        return 'anthropic'
    return 'none'


# ---------------------------------------------------------------------------
# Google Gemini (google-genai SDK)
# ---------------------------------------------------------------------------

def _gemini_client():
    from google import genai
    return genai.Client(api_key=settings.GEMINI_API_KEY)


def _pick_gemini_model(client):
    """
    Choose the best available Gemini model for this API key.

    Lists the models the key can access and prefers the candidates in
    GEMINI_MODEL_CANDIDATES order; falls back to any 'flash' model, then
    the configured default.
    """
    global _gemini_model_cache
    if _gemini_model_cache:
        return _gemini_model_cache

    available = []
    try:
        for model in client.models.list():
            name = (getattr(model, 'name', '') or '').split('/')[-1]
            if not name:
                continue
            actions = getattr(model, 'supported_actions', None) or []
            if not actions or 'generateContent' in actions:
                available.append(name)
    except Exception as exc:
        logger.warning('Gemini model listing failed: %s', type(exc).__name__)

    chosen = None
    for candidate in GEMINI_MODEL_CANDIDATES:
        if candidate in available:
            chosen = candidate
            break
    if chosen is None:
        flash = [n for n in available if 'flash' in n.lower()]
        chosen = flash[0] if flash else (available[0] if available else DEFAULT_MODEL_GEMINI)

    logger.info('Gemini model selected: %s', chosen)
    _gemini_model_cache = chosen
    return chosen


def _split_system(messages):
    """Extract system text and convert chat messages to Gemini contents."""
    system_parts = []
    contents = []
    for m in messages:
        if m['role'] == 'system':
            system_parts.append(m['content'])
            continue
        role = 'model' if m['role'] == 'assistant' else 'user'
        contents.append({'role': role, 'parts': [{'text': m['content']}]})
    # Gemini requires the first turn to be 'user'
    while contents and contents[0]['role'] == 'model':
        contents.pop(0)
    return '\n'.join(system_parts), contents


def _gemini_config(system, max_tokens):
    """Build a GenerateContentConfig, tolerating SDK version differences."""
    kwargs = {
        'system_instruction': system or SYSTEM_PROMPT,
        'max_output_tokens': max_tokens,
    }
    try:
        from google.genai import types
        return types.GenerateContentConfig(**kwargs)
    except Exception:
        return kwargs


def _gemini_chat(messages, max_tokens=1024):
    """Single completion via the Gemini generateContent API."""
    client = _gemini_client()
    system, contents = _split_system(messages)
    try:
        resp = client.models.generate_content(
            model=_pick_gemini_model(client),
            contents=contents,
            config=_gemini_config(system, max_tokens),
        )
    except Exception as exc:
        logger.warning('Gemini request failed: %s', type(exc).__name__)
        raise ProviderError(_friendly_provider_error(exc)) from exc
    return (resp.text or '').strip()


def stream_gemini(messages, max_tokens=1024):
    """Yield text chunks from the Gemini streaming API."""
    client = _gemini_client()
    system, contents = _split_system(messages)
    try:
        stream = client.models.generate_content_stream(
            model=_pick_gemini_model(client),
            contents=contents,
            config=_gemini_config(system, max_tokens),
        )
        for chunk in stream:
            text = getattr(chunk, 'text', None)
            if text:
                yield text
    except Exception as exc:
        logger.warning('Gemini stream failed: %s', type(exc).__name__)
        raise ProviderError(_friendly_provider_error(exc)) from exc


# ---------------------------------------------------------------------------
# Anthropic (fallback provider)
# ---------------------------------------------------------------------------

def _anthropic_chat(messages, max_tokens=1024):
    import anthropic

    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    # Anthropic uses a separate system prompt; merge it into the first user turn
    system = ''
    chat = []
    for m in messages:
        if m['role'] == 'system':
            system = m['content']
        else:
            chat.append({'role': m['role'], 'content': m['content']})
    resp = client.messages.create(
        model=DEFAULT_MODEL_ANTHROPIC,
        max_tokens=max_tokens,
        system=system or 'You are NOVA, a helpful AI assistant.',
        messages=chat,
    )
    return resp.content[0].text.strip()


def chat_messages(messages, max_tokens=1024):
    """Dispatch a chat-style message list to the configured provider."""
    provider = get_provider()
    if provider == 'gemini':
        return _gemini_chat(messages, max_tokens)
    if provider == 'anthropic':
        return _anthropic_chat(messages, max_tokens)
    raise RuntimeError('No AI provider configured.')


def stream_chat(messages, max_tokens=1024):
    """
    Yield response chunks from the configured provider.

    Raises RuntimeError if no provider is configured.
    """
    provider = get_provider()
    if provider == 'gemini':
        yield from stream_gemini(messages, max_tokens)
    elif provider == 'anthropic':
        yield from stream_anthropic(messages, max_tokens)
    else:
        raise RuntimeError('No AI provider configured.')


def stream_anthropic(messages, max_tokens=1024):
    """Yield text chunks from Anthropic streaming API."""
    import anthropic

    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    system = ''
    chat = []
    for m in messages:
        if m['role'] == 'system':
            system = m['content']
        else:
            chat.append({'role': m['role'], 'content': m['content']})

    with client.messages.stream(
        model=DEFAULT_MODEL_ANTHROPIC,
        max_tokens=max_tokens,
        system=system or 'You are NOVA, a helpful AI assistant.',
        messages=chat,
    ) as stream:
        for text in stream.text_stream:
            yield text


def chat_completion(prompt, system=None, max_tokens=1024):
    """
    Send a single-turn prompt to the configured provider.

    Returns the assistant's text reply. Raises RuntimeError if no
    provider is configured.
    """
    provider = get_provider()
    if provider == 'none':
        raise RuntimeError('No AI provider configured.')

    messages = []
    if system:
        messages.append({'role': 'system', 'content': system})
    messages.append({'role': 'user', 'content': prompt})

    return chat_messages(messages, max_tokens)


def generate_response(prompt):
    """
    Generate an AI response for the given prompt.

    Falls back to a placeholder message when no provider is configured
    so the app remains usable during development.
    """
    provider = get_provider()
    if provider == 'none':
        return (
            f'[NOVA AI] You said: "{prompt}". '
            'Connect an AI provider API key to get real responses.'
        )
    try:
        return chat_completion(prompt)
    except Exception:
        logger.exception('AI provider call failed')
        return 'Sorry — the AI provider request failed. Please try again.'


def summarize_text(text, title=''):
    """Generate a concise summary of document text via the AI provider."""
    title_part = f' titled "{title}"' if title else ''
    prompt = (
        f'Summarize the following document{title_part} '
        'in clear bullet points. Cover the main topic, key facts, '
        'and any conclusions. Keep it under 300 words.\n\n'
        f'---\n{text}\n---'
    )
    return chat_completion(prompt, max_tokens=800)


# ---------------------------------------------------------------------------
# Structured AI features
# ---------------------------------------------------------------------------

WRITE_MODES = {
    'email': {
        'label': 'Email Writer',
        'fields': ['purpose', 'recipient', 'tone'],
    },
    'content': {
        'label': 'Content Writer',
        'fields': ['topic', 'audience', 'length'],
    },
    'caption': {
        'label': 'Caption Generator',
        'fields': ['topic', 'platform', 'vibe'],
    },
    'message': {
        'label': 'Message Writer',
        'fields': ['situation', 'relationship', 'mood'],
    },
}

MAX_FIELD_LENGTH = 500


def build_write_prompt(mode, fields):
    """Build the prompt for a structured writing task."""
    if mode not in WRITE_MODES:
        raise ValueError(f'Unknown write mode: {mode}')

    # sanitize: only keep known fields, truncate values
    clean = {}
    for key in WRITE_MODES[mode]['fields']:
        value = str(fields.get(key, '')).strip()[:MAX_FIELD_LENGTH]
        clean[key] = value

    if mode == 'email':
        return (
            f'Write a {clean["tone"].lower() or "professional"} email to '
            f'{clean["recipient"] or "the recipient"} about: '
            f'{clean["purpose"] or "a general matter"}. '
            'Include a subject line and body.'
        )
    if mode == 'content':
        return (
            f'Write a {clean["length"].lower() or "medium"} article about '
            f'"{clean["topic"] or "your topic"}" for '
            f'{clean["audience"] or "a general audience"}. '
            'Include a headline and subheadings.'
        )
    if mode == 'caption':
        return (
            f'Write 3 {clean["vibe"].lower() or "engaging"} '
            f'{clean["platform"] or "social media"} captions for a post '
            f'about "{clean["topic"] or "your topic"}". '
            'Include relevant hashtags.'
        )
    # message
    return (
        f'Write a {clean["mood"].lower() or "casual"} message to my '
        f'{clean["relationship"].lower() or "friend"} about: '
        f'{clean["situation"] or "a general matter"}. '
        'Keep it natural and concise.'
    )


def analyze_resume_text(text):
    """
    Analyze resume text and return a structured dict:
    {score, summary, skills, strengths, weaknesses, suggestions}

    The score is an *explainable estimate* of resume strength — not a
    prediction of hiring outcomes.
    """
    prompt = (
        'You are an expert resume reviewer. Analyze the resume below and '
        'respond with ONLY valid JSON (no markdown fences) in this exact shape:\n'
        '{\n'
        '  "score": <integer 0-100 estimating overall resume strength>,\n'
        '  "summary": "<2-3 sentence overview>",\n'
        '  "skills": [{"name": "<skill>", "level": <0-100>}],\n'
        '  "strengths": ["<point>", ...],\n'
        '  "weaknesses": ["<point>", ...],\n'
        '  "suggestions": ["<actionable improvement>", ...]\n'
        '}\n\n'
        'Base the score on clarity, quantified achievements, relevant '
        'skills, and structure — explain your reasoning in summary. '
        'Do not guarantee hiring outcomes.\n\n'
        f'--- RESUME ---\n{text}\n---'
    )
    raw = chat_completion(prompt, max_tokens=1500)
    return _parse_json_response(raw)


def _parse_json_response(raw):
    """Parse a JSON object from model output, tolerating markdown fences."""
    import json
    import re

    text = raw.strip()
    fence = re.search(r'```(?:json)?\s*(\{.*\})\s*```', text, re.DOTALL)
    if fence:
        text = fence.group(1)
    else:
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            text = match.group(0)
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        return {
            'score': None,
            'summary': raw,
            'skills': [],
            'strengths': [],
            'weaknesses': [],
            'suggestions': ['AI returned an unstructured response — try again.'],
            'raw': raw,
        }

    # normalize fields defensively
    skills = [
        {'name': str(s.get('name', '')), 'level': int(s.get('level', 0))}
        for s in data.get('skills', []) if isinstance(s, dict)
    ][:12]
    return {
        'score': data.get('score'),
        'summary': str(data.get('summary', '')),
        'skills': skills,
        'strengths': [str(x) for x in data.get('strengths', [])][:8],
        'weaknesses': [str(x) for x in data.get('weaknesses', [])][:8],
        'suggestions': [str(x) for x in data.get('suggestions', [])][:8],
    }
