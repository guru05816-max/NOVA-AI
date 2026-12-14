import io
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import Document


def make_file(name='doc.txt', content=b'hello world', ctype='text/plain'):
    return SimpleUploadedFile(name, content, content_type=ctype)


@override_settings(GEMINI_API_KEY='', ANTHROPIC_API_KEY='')
class DocumentsAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(username='alice', password='pw')
        self.bob = User.objects.create_user(username='bob', password='pw')

    def test_requires_auth(self):
        res = self.client.get('/api/documents/')
        self.assertIn(res.status_code, (401, 403))

    def test_upload_txt(self):
        self.client.force_authenticate(self.alice)
        res = self.client.post('/api/documents/', {
            'title': 'Notes', 'file': make_file(),
        }, format='multipart')
        self.assertEqual(res.status_code, 201)
        doc = Document.objects.get()
        self.assertEqual(doc.user, self.alice)
        self.assertEqual(doc.status, 'pending')
        self.assertEqual(doc.file_size, len(b'hello world'))

    def test_upload_pdf_accepted(self):
        self.client.force_authenticate(self.alice)
        pdf = b'%PDF-1.4 fake content'
        res = self.client.post('/api/documents/', {
            'title': 'Paper', 'file': make_file('paper.pdf', pdf, 'application/pdf'),
        }, format='multipart')
        self.assertEqual(res.status_code, 201)

    def test_rejects_disallowed_type(self):
        self.client.force_authenticate(self.alice)
        bad = make_file('evil.exe', b'MZ', 'application/octet-stream')
        res = self.client.post('/api/documents/', {
            'title': 'Bad', 'file': bad,
        }, format='multipart')
        self.assertEqual(res.status_code, 400)

    def test_rejects_fake_pdf(self):
        self.client.force_authenticate(self.alice)
        fake = make_file('fake.pdf', b'not a real pdf', 'application/pdf')
        res = self.client.post('/api/documents/', {
            'title': 'Fake', 'file': fake,
        }, format='multipart')
        self.assertEqual(res.status_code, 400)

    def test_rejects_empty_file(self):
        self.client.force_authenticate(self.alice)
        empty = make_file('empty.txt', b'', 'text/plain')
        res = self.client.post('/api/documents/', {
            'title': 'Empty', 'file': empty,
        }, format='multipart')
        self.assertEqual(res.status_code, 400)

    def test_rejects_oversized_file(self):
        self.client.force_authenticate(self.alice)
        big = make_file('big.txt', b'x' * (Document.MAX_SIZE + 1))
        res = self.client.post('/api/documents/', {
            'title': 'Big', 'file': big,
        }, format='multipart')
        self.assertEqual(res.status_code, 400)

    def test_privacy_between_users(self):
        doc = Document.objects.create(
            user=self.alice, title='Secret', file='documents/x.txt',
            file_type='text/plain', file_size=5,
        )
        self.client.force_authenticate(self.bob)
        res = self.client.get(f'/api/documents/{doc.id}/')
        self.assertEqual(res.status_code, 404)
        res = self.client.get('/api/documents/')
        self.assertEqual(len(res.json()['results']), 0)

    def test_summarize_without_provider_returns_503(self):
        doc = Document.objects.create(
            user=self.alice, title='Doc', file='documents/x.txt',
            file_type='text/plain', file_size=5,
        )
        doc.file.save('x.txt', make_file(), save=True)
        self.client.force_authenticate(self.alice)
        res = self.client.post(f'/api/documents/{doc.id}/summarize/')
        self.assertEqual(res.status_code, 503)

    @patch('documents.views.summarize_text', return_value='A short summary.')
    @patch('documents.views.get_provider', return_value='gemini')
    def test_summarize_with_provider(self, _gp, _st):
        doc = Document.objects.create(
            user=self.alice, title='Doc', file='documents/y.txt',
            file_type='text/plain', file_size=11,
        )
        doc.file.save('y.txt', make_file('y.txt', b'hello world'), save=True)
        self.client.force_authenticate(self.alice)
        res = self.client.post(f'/api/documents/{doc.id}/summarize/')
        self.assertEqual(res.status_code, 200)
        doc.refresh_from_db()
        self.assertEqual(doc.status, 'completed')
        self.assertEqual(doc.summary, 'A short summary.')
        self.assertIsNotNone(doc.processed_at)

    @patch('documents.views.get_provider', return_value='none')
    def test_analyze_without_provider_503(self, _gp):
        doc = Document.objects.create(
            user=self.alice, title='Resume', file='documents/r.txt',
            file_type='text/plain', file_size=11,
        )
        doc.file.save('r.txt', make_file('r.txt', b'John Doe resume'), save=True)
        self.client.force_authenticate(self.alice)
        res = self.client.post(f'/api/documents/{doc.id}/analyze/')
        self.assertEqual(res.status_code, 503)

    @patch('documents.views.analyze_resume_text', return_value={
        'score': 82, 'summary': 'Strong resume', 'skills': [{'name': 'Python', 'level': 90}],
        'strengths': ['Clear structure'], 'weaknesses': ['No metrics'],
        'suggestions': ['Add numbers'],
    })
    @patch('documents.views.get_provider', return_value='gemini')
    def test_analyze_with_provider(self, _gp, _an):
        doc = Document.objects.create(
            user=self.alice, title='Resume', file='documents/r2.txt',
            file_type='text/plain', file_size=15,
        )
        doc.file.save('r2.txt', make_file('r2.txt', b'Jane Doe resume'), save=True)
        self.client.force_authenticate(self.alice)
        res = self.client.post(f'/api/documents/{doc.id}/analyze/')
        self.assertEqual(res.status_code, 200)
        data = res.json()['analysis']
        self.assertEqual(data['score'], 82)
        self.assertEqual(data['skills'][0]['name'], 'Python')
        doc.refresh_from_db()
        self.assertEqual(doc.analysis['score'], 82)
