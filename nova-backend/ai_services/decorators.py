"""Rate limiting + usage logging for AI endpoints."""

import functools
import os

from django.core.cache import cache
from django.utils import timezone
from rest_framework.response import Response

from .models import AIRequestLog

AI_RATE_LIMIT = 30          # requests per minute (burst limit)
AI_RATE_WINDOW = 60         # seconds
# Configurable daily cap per user; 0 disables the daily limit
AI_DAILY_LIMIT = int(os.environ.get('AI_DAILY_REQUEST_LIMIT', '200'))


def _get_request(args, kwargs):
    """Find the DRF request whether decorating a view or a viewset method."""
    if args:
        first = args[0]
        # ViewSet method: first arg is `self` which has .request
        if hasattr(first, 'request'):
            return first.request
        return first
    return kwargs.get('request')


def log_ai_request(user, feature, status='success'):
    """Record an AI request for usage analytics. Never raises."""
    try:
        AIRequestLog.objects.create(user=user, feature=feature, status=status)
    except Exception:
        pass


def ai_rate_limit(feature='chat'):
    """
    Per-user limits: AI_RATE_LIMIT/minute burst + AI_DAILY_LIMIT/day.
    Logs every allowed request to AIRequestLog for usage stats.
    Works on both function views and viewset methods.
    """
    def decorator(view_func):
        @functools.wraps(view_func)
        def wrapper(*args, **kwargs):
            request = _get_request(args, kwargs)
            user = getattr(request, 'user', None) if request else None
            if user is not None and user.is_authenticated:
                # Burst limit (per minute)
                key = f'ai_rate:{user.id}'
                count = cache.get(key, 0)
                if count >= AI_RATE_LIMIT:
                    log_ai_request(user, feature, 'rate_limited')
                    return Response(
                        {'error': 'Rate limit exceeded. Please wait a minute and try again.'},
                        status=429,
                    )
                cache.set(key, count + 1, AI_RATE_WINDOW)

                # Daily limit (configurable via AI_DAILY_REQUEST_LIMIT)
                if AI_DAILY_LIMIT > 0:
                    today = timezone.localdate()
                    used = AIRequestLog.objects.filter(
                        user=user, created_at__date=today
                    ).count()
                    if used >= AI_DAILY_LIMIT:
                        log_ai_request(user, feature, 'rate_limited')
                        return Response(
                            {'error': f'Daily AI request limit reached ({AI_DAILY_LIMIT}/day). Resets at midnight.'},
                            status=429,
                        )

                log_ai_request(user, feature, 'success')
            return view_func(*args, **kwargs)
        return wrapper
    return decorator
