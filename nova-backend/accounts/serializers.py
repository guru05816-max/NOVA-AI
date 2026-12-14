from rest_framework import serializers
from django.contrib.auth.models import User

from .models import FavoritePrompt, Profile


class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = Profile
        fields = ['id', 'username', 'email', 'avatar_url', 'bio', 'created_at']


class UserSerializer(serializers.ModelSerializer):
    profile = ProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'profile']
        read_only_fields = ['id']


class FavoritePromptSerializer(serializers.ModelSerializer):
    class Meta:
        model = FavoritePrompt
        fields = ['id', 'title', 'prompt', 'category', 'created_at']
        read_only_fields = ['id', 'created_at']
