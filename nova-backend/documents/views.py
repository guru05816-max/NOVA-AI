import logging

from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from ai_services.decorators import ai_rate_limit
from ai_services.services import (
    ProviderError,
    analyze_resume_text,
    get_provider,
    summarize_text,
)

from .models import Document
from .serializers import DocumentSerializer

logger = logging.getLogger(__name__)

MAX_EXTRACT_CHARS = 12000  # keep prompts within model context limits


def extract_text(document):
    """Extract plain text from an uploaded TXT or PDF file."""
    try:
        with document.file.open('rb') as fh:
            if document.file.name.lower().endswith('.pdf'):
                try:
                    from pypdf import PdfReader
                    import io
                    reader = PdfReader(io.BytesIO(fh.read()))
                    text = '\n'.join(
                        (page.extract_text() or '') for page in reader.pages
                    )
                except ImportError:
                    logger.warning('pypdf not installed; cannot extract PDF text')
                    return ''
            else:
                text = fh.read().decode('utf-8', errors='replace')
        return text[:MAX_EXTRACT_CHARS]
    except Exception:
        logger.exception('Failed to extract text from document %s', document.id)
        return ''


class DocumentViewSet(viewsets.ModelViewSet):
    """CRUD + summarization for the current user's documents."""
    serializer_class = DocumentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Document.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        uploaded = self.request.FILES.get('file')
        size = uploaded.size if uploaded else 0
        file_type = uploaded.content_type if uploaded else ''
        serializer.save(
            user=self.request.user, file_size=size, file_type=file_type
        )

    @action(detail=True, methods=['post'])
    @ai_rate_limit('summarize')
    def summarize(self, request, pk=None):
        """
        Extract the document text and generate an AI summary.

        Returns 503 if no AI provider is configured.
        """
        document = self.get_object()
        if get_provider() == 'none':
            return Response(
                {'error': 'No AI provider configured. Set GEMINI_API_KEY or ANTHROPIC_API_KEY.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        document.status = 'processing'
        document.save(update_fields=['status'])

        text = extract_text(document)
        if not text.strip():
            document.status = 'failed'
            document.save(update_fields=['status'])
            return Response(
                {'error': 'Could not extract text from this file.'},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        try:
            summary = summarize_text(text, title=document.title)
        except ProviderError as exc:
            logger.warning('Summarize provider error: %s', exc)
            document.status = 'failed'
            document.save(update_fields=['status'])
            return Response({'error': str(exc)}, status=status.HTTP_502_BAD_GATEWAY)
        except Exception:
            logger.exception('Summarize failed')
            document.status = 'failed'
            document.save(update_fields=['status'])
            return Response(
                {'error': 'AI summarization failed. Please try again.'},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        document.summary = summary
        document.status = 'completed'
        document.processed_at = timezone.now()
        document.save(update_fields=['summary', 'status', 'processed_at'])

        return Response(DocumentSerializer(document).data)

    @action(detail=True, methods=['post'])
    @ai_rate_limit('analyze')
    def analyze(self, request, pk=None):
        """
        Resume analysis: extract text, run structured AI analysis,
        and store the result in document.analysis.
        """
        document = self.get_object()
        if get_provider() == 'none':
            return Response(
                {'error': 'No AI provider configured. Set GEMINI_API_KEY or ANTHROPIC_API_KEY.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        text = extract_text(document)
        if not text.strip():
            return Response(
                {'error': 'Could not extract text from this file.'},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        try:
            analysis = analyze_resume_text(text)
        except ProviderError as exc:
            logger.warning('Resume analysis provider error: %s', exc)
            return Response({'error': str(exc)}, status=status.HTTP_502_BAD_GATEWAY)
        except Exception:
            logger.exception('Resume analysis failed')
            return Response(
                {'error': 'AI analysis failed. Please try again.'},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        document.analysis = analysis
        document.status = 'completed'
        document.processed_at = timezone.now()
        document.save(update_fields=['analysis', 'status', 'processed_at'])

        return Response({'analysis': analysis})
