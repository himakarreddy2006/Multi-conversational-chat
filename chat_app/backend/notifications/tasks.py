from celery import shared_task
from django.contrib.auth import get_user_model
from .models import PushNotification
from .fcm import send_fcm_notification

User = get_user_model()


@shared_task(bind=True, max_retries=3)
def send_push_notification_task(self, recipient_id, title, body, data=None):
    try:
        user = User.objects.get(id=recipient_id)

        # Save to DB
        PushNotification.objects.create(
            recipient=user, title=title, body=body, data=data or {}
        )

        # Send via FCM if token exists and user status allows it
        if user.fcm_token and user.status != 'dnd':
            send_fcm_notification(user.fcm_token, title, body, data)

    except User.DoesNotExist:
        pass
    except Exception as exc:
        raise self.retry(exc=exc, countdown=30)
