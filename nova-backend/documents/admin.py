from django.contrib import admin

from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'file_type', 'file_size', 'status', 'created_at')
    list_filter = ('status', 'file_type')
    search_fields = ('title', 'user__username')
    readonly_fields = ('file_size', 'processed_at')
