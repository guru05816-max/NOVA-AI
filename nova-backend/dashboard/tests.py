from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from conversations.models import Conversation, Message
from documents.models import Document


class DashboardAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(username='alice', password='pw')
        self.bob = User.objects.create_user(username='bob', password='pw')

    def test_requires_auth(self):
        res = self.client.get('/api/dashboard/stats/')
        self.assertIn(res.status_code, (401, 403))

    def test_stats_shape_and_isolation(self):
        conv = Conversation.objects.create(user=self.alice, title='A')
        Message.objects.create(conversation=conv, role='user', content='hi')
        Message.objects.create(conversation=conv, role='assistant', content='yo')
        Document.objects.create(
            user=self.alice, title='Doc', file='d.txt',
            file_type='text/plain', file_size=1,
        )
        # bob's data must not leak
        bconv = Conversation.objects.create(user=self.bob, title='B')
        Message.objects.create(conversation=bconv, role='user', content='secret')

        self.client.force_authenticate(self.alice)
        res = self.client.get('/api/dashboard/stats/')
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertEqual(data['totals']['conversations'], 1)
        self.assertEqual(data['totals']['documents'], 1)
        self.assertEqual(data['totals']['messages'], 2)
        self.assertEqual(data['usage']['ai_responses_total'], 1)
        self.assertIn('activity', data)
        self.assertIn('message_roles', data)
        self.assertIn('recent_activity', data)
        titles = [a.get('conversation_title') or a.get('title') for a in data['recent_activity']]
        self.assertNotIn('B', titles)
