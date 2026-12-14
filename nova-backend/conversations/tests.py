from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Conversation, Message


class ConversationsAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(username='alice', password='pw')
        self.bob = User.objects.create_user(username='bob', password='pw')
        self.conv = Conversation.objects.create(user=self.alice, title='Alice chat')
        Message.objects.create(
            conversation=self.conv, role='user', content='hello there'
        )
        self.bob_conv = Conversation.objects.create(user=self.bob, title='Bob chat')

    def test_requires_auth(self):
        res = self.client.get('/api/conversations/')
        self.assertIn(res.status_code, (401, 403))

    def test_list_only_own_conversations(self):
        self.client.force_authenticate(self.alice)
        res = self.client.get('/api/conversations/')
        titles = [c['title'] for c in res.json()['results']]
        self.assertIn('Alice chat', titles)
        self.assertNotIn('Bob chat', titles)

    def test_create_and_detail(self):
        self.client.force_authenticate(self.alice)
        res = self.client.post(
            '/api/conversations/', {'title': 'New one'}, format='json'
        )
        self.assertEqual(res.status_code, 201)
        cid = res.json()['id']
        res = self.client.get(f'/api/conversations/{cid}/')
        self.assertEqual(res.status_code, 200)

    def test_cannot_access_other_users_conversation(self):
        self.client.force_authenticate(self.bob)
        res = self.client.get(f'/api/conversations/{self.conv.id}/')
        self.assertEqual(res.status_code, 404)
        res = self.client.delete(f'/api/conversations/{self.conv.id}/')
        self.assertEqual(res.status_code, 404)
        self.assertTrue(Conversation.objects.filter(id=self.conv.id).exists())

    def test_add_message(self):
        self.client.force_authenticate(self.alice)
        res = self.client.post(
            f'/api/conversations/{self.conv.id}/messages/',
            {'role': 'assistant', 'content': 'hi!'},
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(self.conv.messages.count(), 2)

    def test_search_by_title_and_content(self):
        self.client.force_authenticate(self.alice)
        res = self.client.get('/api/conversations/?search=hello')
        titles = [c['title'] for c in res.json()['results']]
        self.assertIn('Alice chat', titles)  # matched via message content

        res = self.client.get('/api/conversations/?search=nonexistent')
        self.assertEqual(res.json()['count'], 0)

    def test_delete_conversation(self):
        self.client.force_authenticate(self.alice)
        res = self.client.delete(f'/api/conversations/{self.conv.id}/')
        self.assertEqual(res.status_code, 204)
        self.assertFalse(Conversation.objects.filter(id=self.conv.id).exists())

    def test_recent_action(self):
        self.client.force_authenticate(self.alice)
        res = self.client.get('/api/conversations/recent/')
        self.assertEqual(res.status_code, 200)
