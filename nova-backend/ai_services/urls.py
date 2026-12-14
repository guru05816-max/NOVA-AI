from django.urls import path

from .views import chat, chat_stream, provider_status, regenerate, write

urlpatterns = [
    path('chat/', chat, name='ai-chat'),
    path('chat/stream/', chat_stream, name='ai-chat-stream'),
    path('regenerate/', regenerate, name='ai-regenerate'),
    path('write/', write, name='ai-write'),
    path('provider/', provider_status, name='ai-provider'),
]
