from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Profile


class AccountsAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='alice', password='secret123', email='a@x.com'
        )
        self.other = User.objects.create_user(username='bob', password='pw')

    def test_register_creates_user_and_profile(self):
        res = self.client.post('/api/accounts/register/', {
            'username': 'carol', 'email': 'c@x.com', 'password': 'pw12345',
        }, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertTrue(User.objects.filter(username='carol').exists())
        self.assertTrue(Profile.objects.filter(user__username='carol').exists())

    def test_register_duplicate_username_rejected(self):
        res = self.client.post('/api/accounts/register/', {
            'username': 'alice', 'password': 'pw12345',
        }, format='json')
        self.assertEqual(res.status_code, 400)

    def test_register_missing_fields(self):
        res = self.client.post('/api/accounts/register/', {}, format='json')
        self.assertEqual(res.status_code, 400)

    def test_profile_requires_auth(self):
        res = self.client.get('/api/accounts/profiles/me/')
        self.assertIn(res.status_code, (401, 403))

    def test_profile_me_and_update(self):
        self.client.force_authenticate(self.user)
        res = self.client.get('/api/accounts/profiles/me/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['username'], 'alice')

        res = self.client.patch(
            '/api/accounts/profiles/me/', {'bio': 'Hello world'}, format='json'
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['bio'], 'Hello world')

    def test_password_is_hashed(self):
        self.user.refresh_from_db()
        self.assertNotEqual(self.user.password, 'secret123')
        self.assertTrue(self.user.check_password('secret123'))

    def test_logout(self):
        self.client.force_login(self.user)
        res = self.client.post('/api/accounts/logout/')
        self.assertEqual(res.status_code, 200)


class FavoritesAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(username='alice', password='pw')
        self.bob = User.objects.create_user(username='bob', password='pw')

    def test_crud_favorites(self):
        self.client.force_authenticate(self.alice)
        res = self.client.post('/api/accounts/favorites/', {
            'title': 'Blog outline', 'prompt': 'Outline a blog about X', 'category': 'Writing',
        }, format='json')
        self.assertEqual(res.status_code, 201)
        fid = res.json()['id']

        res = self.client.get('/api/accounts/favorites/')
        self.assertEqual(res.json()['count'], 1)

        res = self.client.delete(f'/api/accounts/favorites/{fid}/')
        self.assertEqual(res.status_code, 204)

    def test_favorites_private(self):
        self.client.force_authenticate(self.alice)
        res = self.client.post('/api/accounts/favorites/', {
            'title': 'T', 'prompt': 'secret prompt',
        }, format='json')
        fid = res.json()['id']

        self.client.force_authenticate(self.bob)
        res = self.client.get('/api/accounts/favorites/')
        self.assertEqual(res.json()['count'], 0)
        res = self.client.delete(f'/api/accounts/favorites/{fid}/')
        self.assertEqual(res.status_code, 404)
