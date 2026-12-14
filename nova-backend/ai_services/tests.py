from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from conversations.models import Conversation, Message


@override_settings(GEMINI_API_KEY='', ANTHROPIC_API_KEY='')
class AIServicesAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='alice', password='pw')

    def test_chat_requires_auth(self):
        res = self.client.post('/api/ai/chat/', {'prompt': 'hi'}, format='json')
        self.assertIn(res.status_code, (401, 403))

    def test_chat_requires_prompt(self):
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/chat/', {}, format='json')
        self.assertEqual(res.status_code, 400)

    def test_chat_without_provider_returns_placeholder(self):
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/chat/', {'prompt': 'hello'}, format='json')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn('conversation_id', data)
        self.assertEqual(data['message']['role'], 'assistant')
        # conversation + both messages persisted
        conv = Conversation.objects.get(id=data['conversation_id'])
        self.assertEqual(conv.user, self.user)
        self.assertEqual(conv.messages.count(), 2)

    def test_chat_with_existing_conversation(self):
        conv = Conversation.objects.create(user=self.user, title='Existing')
        self.client.force_authenticate(self.user)
        res = self.client.post(
            '/api/ai/chat/',
            {'prompt': 'follow up', 'conversation_id': conv.id},
            format='json',
        )
        self.assertEqual(res.json()['conversation_id'], conv.id)
        self.assertEqual(conv.messages.count(), 2)

    def test_chat_cannot_use_other_users_conversation(self):
        other = User.objects.create_user(username='bob', password='pw')
        conv = Conversation.objects.create(user=other, title='Bobs')
        self.client.force_authenticate(self.user)
        res = self.client.post(
            '/api/ai/chat/',
            {'prompt': 'hi', 'conversation_id': conv.id},
            format='json',
        )
        # falls back to creating a new conversation owned by alice
        self.assertNotEqual(res.json()['conversation_id'], conv.id)

    @patch('ai_services.views.chat_messages', return_value='AI says hi')
    def test_chat_with_provider_uses_history(self, mock_chat):
        conv = Conversation.objects.create(user=self.user, title='Ctx')
        Message.objects.create(conversation=conv, role='user', content='first')
        self.client.force_authenticate(self.user)
        with patch('ai_services.views.get_provider', return_value='gemini'):
            res = self.client.post(
                '/api/ai/chat/',
                {'prompt': 'second', 'conversation_id': conv.id},
                format='json',
            )
        self.assertEqual(res.json()['message']['content'], 'AI says hi')
        # history messages were passed to the provider
        sent = mock_chat.call_args[0][0]
        roles = [m['role'] for m in sent]
        self.assertIn('first', str(sent))
        self.assertIn('second', str(sent))

    def test_provider_status_requires_auth(self):
        res = self.client.get('/api/ai/provider/')
        self.assertIn(res.status_code, (401, 403))
        self.client.force_authenticate(self.user)
        res = self.client.get('/api/ai/provider/')
        self.assertEqual(res.status_code, 200)
        self.assertIn(res.json()['provider'], ('none', 'gemini', 'anthropic'))

    def test_stream_requires_conversation_id(self):
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/chat/stream/', {'prompt': 'hi'}, format='json')
        self.assertEqual(res.status_code, 400)

    def test_stream_without_provider_returns_503(self):
        conv = Conversation.objects.create(user=self.user, title='S')
        self.client.force_authenticate(self.user)
        res = self.client.post(
            '/api/ai/chat/stream/',
            {'prompt': 'hi', 'conversation_id': conv.id},
            format='json',
        )
        self.assertEqual(res.status_code, 503)

    @patch('ai_services.views.stream_chat')
    @patch('ai_services.views.get_provider', return_value='gemini')
    def test_stream_returns_chunks_and_saves_message(self, _gp, mock_stream):
        mock_stream.return_value = iter(['Hello', ' world', '!'])
        conv = Conversation.objects.create(user=self.user, title='S')
        self.client.force_authenticate(self.user)
        res = self.client.post(
            '/api/ai/chat/stream/',
            {'prompt': 'hi', 'conversation_id': conv.id},
            format='json',
        )
        self.assertEqual(res.status_code, 200)
        body = b''.join(res.streaming_content).decode()
        self.assertEqual(body, 'Hello world!')
        # assistant message persisted
        self.assertTrue(
            conv.messages.filter(role='assistant', content='Hello world!').exists()
        )

    @patch('ai_services.views.chat_completion', return_value='Generated text')
    @patch('ai_services.views.get_provider', return_value='gemini')
    def test_write_endpoint(self, _gp, _chat):
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/write/', {
            'mode': 'email',
            'fields': {'purpose': 'Say hi', 'recipient': 'boss', 'tone': 'Professional'},
        }, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['text'], 'Generated text')
        self.assertEqual(res.json()['mode'], 'email')

    def test_write_rejects_bad_mode(self):
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/write/', {'mode': 'hack', 'fields': {}}, format='json')
        self.assertEqual(res.status_code, 400)

    @patch('ai_services.views.get_provider', return_value='none')
    def test_write_without_provider_503(self, _gp):
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/write/', {'mode': 'email', 'fields': {}}, format='json')
        self.assertEqual(res.status_code, 503)

    @patch('ai_services.views.chat_completion')
    def test_prompt_length_limit(self, mock_cc):
        mock_cc.return_value = '{}'
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/chat/', {'prompt': 'x' * 9000}, format='json')
        self.assertEqual(res.status_code, 400)

    @patch('ai_services.views.generate_response', return_value='new reply')
    def test_regenerate_replaces_last_assistant(self, _gr):
        conv = Conversation.objects.create(user=self.user, title='R')
        Message.objects.create(conversation=conv, role='user', content='q?')
        Message.objects.create(conversation=conv, role='assistant', content='old')
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/regenerate/', {
            'conversation_id': conv.id,
        }, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['message']['content'], 'new reply')
        contents = list(conv.messages.values_list('content', flat=True))
        self.assertIn('new reply', contents)
        self.assertNotIn('old', contents)

    def test_regenerate_requires_assistant_message(self):
        conv = Conversation.objects.create(user=self.user, title='R2')
        Message.objects.create(conversation=conv, role='user', content='only user')
        self.client.force_authenticate(self.user)
        res = self.client.post('/api/ai/regenerate/', {
            'conversation_id': conv.id,
        }, format='json')
        self.assertEqual(res.status_code, 400)

    def test_usage_logged(self):
        from ai_services.models import AIRequestLog
        self.client.force_authenticate(self.user)
        self.client.post('/api/ai/chat/', {'prompt': 'hi'}, format='json')
        self.assertTrue(
            AIRequestLog.objects.filter(user=self.user, feature='chat').exists()
        )
