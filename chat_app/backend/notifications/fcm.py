import requests
from django.conf import settings


def send_fcm_notification(fcm_token: str, title: str, body: str, data: dict = None):
    """Send push notification via Firebase Cloud Messaging (legacy HTTP API)."""
    if not fcm_token or not settings.FCM_SERVER_KEY:
        return False

    payload = {
        'to': fcm_token,
        'notification': {'title': title, 'body': body, 'sound': 'default'},
        'data': data or {},
        'priority': 'high',
    }

    resp = requests.post(
        'https://fcm.googleapis.com/fcm/send',
        json=payload,
        headers={
            'Authorization': f'key={settings.FCM_SERVER_KEY}',
            'Content-Type': 'application/json',
        },
        timeout=10,
    )
    return resp.status_code == 200
