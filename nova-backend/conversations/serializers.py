from rest_framework import serializers

from .models import Conversation, Message


class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = ['id', 'role', 'content', 'created_at']
        read_only_fields = ['id', 'created_at']


class ConversationSerializer(serializers.ModelSerializer):
    messages = MessageSerializer(many=True, read_only=True)
    message_count = serializers.IntegerField(
        source='messages.count', read_only=True
    )

    class Meta:
        model = Conversation
        fields = [
            'id', 'title', 'messages', 'message_count',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ConversationListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for the sidebar conversation list."""

    class Meta:
        model = Conversation
        fields = ['id', 'title', 'created_at', 'updated_at']
