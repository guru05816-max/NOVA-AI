from django.conf import settings
from django.contrib.auth.models import User
from django.db import models


class Profile(models.Model):
    """Extra profile data attached to a Django auth User."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    avatar_url = models.URLField(blank=True)
    bio = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Profile of {self.user.username}"


class FavoritePrompt(models.Model):
    """A prompt template a user has saved to their favorites."""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='favorite_prompts',
    )
    title = models.CharField(max_length=255)
    prompt = models.TextField()
    category = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = ['user', 'prompt']

    def __str__(self):
        return f"{self.title} ({self.user.username})"
