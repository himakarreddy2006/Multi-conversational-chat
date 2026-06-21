from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import serializers
from .models import PushNotification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model  = PushNotification
        fields = ['id', 'title', 'body', 'data', 'is_read', 'sent_at']


class NotificationListView(generics.ListAPIView):
    serializer_class   = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PushNotification.objects.filter(recipient=self.request.user)[:50]


class MarkAllReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        PushNotification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
        return Response({'message': 'All notifications marked as read.'})


class UnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = PushNotification.objects.filter(recipient=request.user, is_read=False).count()
        return Response({'unread': count})
