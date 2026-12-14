from django.contrib import admin

from .models import AIRequestLog


@admin.register(AIRequestLog)
class AIRequestLogAdmin(admin.ModelAdmin):
    list_display = ('user', 'feature', 'status', 'created_at')
    list_filter = ('feature', 'status')
    search_fields = ('user__username',)
    date_hierarchy = 'created_at'
