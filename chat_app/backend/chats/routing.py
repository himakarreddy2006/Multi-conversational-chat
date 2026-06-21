from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'ws/(?P<room_type>channel|dm)/(?P<room_id>[^/]+)/$', consumers.ChatConsumer.as_asgi()),
]
