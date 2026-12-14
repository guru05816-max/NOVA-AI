from django.conf import settings
from django.db import models


class AIRequestLog(models.Model):
    """One row per AI feature invocation — powers usage analytics."""
    FEATURE_CHOICES = [
        ('chat', 'AI Chat'),
        ('chat_stream', 'AI Chat (streaming)'),
        ('write', 'Writing Assistant'),
        ('summarize', 'Document Summary'),
        ('analyze', 'Resume Analysis'),
    ]
    STATUS_CHOICES = [
        ('success', 'Success'),
        ('error', 'Error'),
        ('rate_limited', 'Rate Limited'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='ai_requests',
    )
    feature = models.CharField(max_length=30, choices=FEATURE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='success')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['user', 'created_at'])]

    def __str__(self):
        return f"{self.user.username} · {self.feature} · {self.status}"
