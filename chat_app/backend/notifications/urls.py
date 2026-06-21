from django.urls import path
from .views import NotificationListView, MarkAllReadView, UnreadCountView

urlpatterns = [
    path('',           NotificationListView.as_view()),
    path('read-all/',  MarkAllReadView.as_view()),
    path('unread/',    UnreadCountView.as_view()),
]
