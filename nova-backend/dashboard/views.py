import datetime

from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from ai_services.decorators import AI_DAILY_LIMIT
from ai_services.models import AIRequestLog
from conversations.models import Conversation, Message
from documents.models import Document


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def stats(request):
    """Aggregate statistics powering the dashboard charts."""
    user = request.user
    now = timezone.now()
    today = now.date()
    week_ago = now - timezone.timedelta(days=7)
    thirty_days_ago = now - timezone.timedelta(days=30)

    conversations = Conversation.objects.filter(user=user)
    messages = Message.objects.filter(conversation__user=user)
    documents = Document.objects.filter(user=user)

    # Messages per day over the last 30 days (for Recharts line/area chart)
    daily = (
        messages.filter(created_at__gte=thirty_days_ago)
        .annotate(day=TruncDate('created_at'))
        .values('day')
        .annotate(count=Count('id'))
    )
    counts_by_day = {row['day']: row['count'] for row in daily}
    # Gap-fill so the chart shows every day, including zero-activity days
    activity = []
    for i in range(29, -1, -1):
        day = today - datetime.timedelta(days=i)
        activity.append({'date': day.isoformat(), 'messages': counts_by_day.get(day, 0)})

    # Message counts grouped by role (user vs assistant vs system)
    by_role = messages.values('role').annotate(count=Count('id'))

    # AI usage: provider calls + logged AI feature requests
    ai_logs = AIRequestLog.objects.filter(user=user)
    usage = {
        'messages_today': messages.filter(created_at__date=today).count(),
        'messages_this_week': messages.filter(created_at__gte=week_ago).count(),
        'messages_this_month': messages.filter(
            created_at__year=today.year, created_at__month=today.month
        ).count(),
        'ai_responses_total': messages.filter(role='assistant').count(),
        'ai_requests_today': ai_logs.filter(created_at__date=today).count(),
        'ai_requests_week': ai_logs.filter(created_at__gte=week_ago).count(),
        'ai_requests_total': ai_logs.count(),
        'daily_limit': AI_DAILY_LIMIT,
    }

    # Requests per feature (for a breakdown chart)
    by_feature = (
        ai_logs.values('feature').annotate(count=Count('id')).order_by('-count')
    )

    # Recent activity feed: latest messages across all conversations
    recent_messages = (
        messages.select_related('conversation')
        .order_by('-created_at')[:10]
    )
    recent_activity = [
        {
            'type': 'message',
            'conversation_id': m.conversation_id,
            'conversation_title': m.conversation.title,
            'role': m.role,
            'preview': m.content[:80],
            'created_at': m.created_at,
        }
        for m in recent_messages
    ]

    recent_docs = documents.order_by('-created_at')[:5]
    recent_activity += [
        {
            'type': 'document',
            'document_id': d.id,
            'title': d.title,
            'status': d.status,
            'created_at': d.created_at,
        }
        for d in recent_docs
    ]
    recent_activity.sort(key=lambda a: a['created_at'], reverse=True)

    return Response({
        'totals': {
            'conversations': conversations.count(),
            'messages': messages.count(),
            'documents': documents.count(),
        },
        'usage': usage,
        'activity': activity,
        'message_roles': [
            {'role': row['role'], 'count': row['count']} for row in by_role
        ],
        'ai_requests_by_feature': [
            {'feature': row['feature'], 'count': row['count']} for row in by_feature
        ],
        'recent_activity': recent_activity[:15],
    })
