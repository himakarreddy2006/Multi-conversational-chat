# notifications/models.py
from django.db import models
from django.conf import settings


class PushNotification(models.Model):
    recipient  = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications')
    title      = models.CharField(max_length=255)
    body       = models.TextField()
    data       = models.JSONField(default=dict)
    is_read    = models.BooleanField(default=False)
    sent_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-sent_at']

    def __str__(self):
        return f'{self.recipient.username}: {self.title}'
