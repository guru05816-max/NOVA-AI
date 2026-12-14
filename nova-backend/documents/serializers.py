from rest_framework import serializers

from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = [
            'id', 'title', 'file', 'file_type', 'file_size',
            'status', 'summary', 'analysis', 'processed_at', 'created_at',
        ]
        read_only_fields = [
            'id', 'file_type', 'file_size', 'status',
            'summary', 'analysis', 'processed_at', 'created_at',
        ]

    def validate_file(self, uploaded):
        if uploaded.size == 0:
            raise serializers.ValidationError('File is empty.')
        if uploaded.size > Document.MAX_SIZE:
            raise serializers.ValidationError(
                f'File too large. Maximum size is {Document.MAX_SIZE // (1024*1024)} MB.'
            )
        content_type = uploaded.content_type or ''
        name = uploaded.name.lower()
        is_pdf = name.endswith('.pdf')
        is_txt = name.endswith('.txt')
        allowed = (
            content_type in Document.ALLOWED_TYPES
            or is_pdf
            or is_txt
        )
        if not allowed:
            raise serializers.ValidationError(
                'Only PDF and TXT files are allowed.'
            )
        # Magic-byte check: PDFs must start with %PDF-, TXT must decode
        uploaded.seek(0)
        header = uploaded.read(5)
        uploaded.seek(0)
        if is_pdf and not header.startswith(b'%PDF-'):
            raise serializers.ValidationError('File is not a valid PDF.')
        if is_txt:
            try:
                uploaded.read().decode('utf-8')
            except UnicodeDecodeError:
                raise serializers.ValidationError('Text file must be valid UTF-8.')
            uploaded.seek(0)
        return uploaded
