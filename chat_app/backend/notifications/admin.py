from django.contrib import admin
from .models import PushNotification


@admin.register(PushNotification)
class PushNotificationAdmin(admin.ModelAdmin):
    list_display  = ('recipient', 'title', 'is_read', 'sent_at')
    list_filter   = ('is_read',)
    search_fields = ('recipient__email', 'title')
    readonly_fields = ('sent_at',)
