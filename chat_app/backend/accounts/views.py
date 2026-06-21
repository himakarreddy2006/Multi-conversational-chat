from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from .models import OTPCode
from .serializers import (
    RegisterSerializer, UserSerializer,
    UpdateProfileSerializer, ChangePasswordSerializer
)
from .utils import send_otp_email

User = get_user_model()


def get_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {'refresh': str(refresh), 'access': str(refresh.access_token)}


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        if ser.is_valid():
            user = ser.save()
            send_otp_email(user, OTPCode.PURPOSE_VERIFY)
            return Response({'message': 'Account created. Check your email for OTP.'}, status=201)
        return Response(ser.errors, status=400)


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').lower()
        code  = request.data.get('otp', '')
        try:
            user = User.objects.get(email=email)
            otp  = OTPCode.objects.get(user=user, code=code, purpose=OTPCode.PURPOSE_VERIFY, is_used=False)
            if otp.is_expired():
                return Response({'error': 'OTP expired.'}, status=400)
            otp.is_used = True
            otp.save()
            user.is_verified = True
            user.status = 'online'
            user.save()
            return Response({**get_tokens(user), 'user': UserSerializer(user, context={'request': request}).data})
        except (User.DoesNotExist, OTPCode.DoesNotExist):
            return Response({'error': 'Invalid OTP.'}, status=400)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email    = request.data.get('email', '').lower()
        password = request.data.get('password', '')
        try:
            user = User.objects.get(email=email)
            if not user.check_password(password):
                return Response({'error': 'Invalid credentials.'}, status=401)
            if not user.is_active:
                return Response({'error': 'Account disabled.'}, status=403)
            user.status = 'online'
            user.last_seen = timezone.now()
            user.save(update_fields=['status', 'last_seen'])
            return Response({**get_tokens(user), 'user': UserSerializer(user, context={'request': request}).data})
        except User.DoesNotExist:
            return Response({'error': 'Invalid credentials.'}, status=401)


class LogoutView(APIView):
    def post(self, request):
        try:
            token = RefreshToken(request.data.get('refresh'))
            token.blacklist()
        except Exception:
            pass
        request.user.status = 'offline'
        request.user.last_seen = timezone.now()
        request.user.save(update_fields=['status', 'last_seen'])
        return Response({'message': 'Logged out.'})


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').lower()
        try:
            user = User.objects.get(email=email)
            send_otp_email(user, OTPCode.PURPOSE_RESET)
            return Response({'message': f'OTP sent to {email}.'})
        except User.DoesNotExist:
            return Response({'error': 'No account with this email.'}, status=404)


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email    = request.data.get('email', '').lower()
        code     = request.data.get('otp', '')
        password = request.data.get('new_password', '')
        try:
            user = User.objects.get(email=email)
            otp  = OTPCode.objects.get(user=user, code=code, purpose=OTPCode.PURPOSE_RESET, is_used=False)
            if otp.is_expired():
                return Response({'error': 'OTP expired.'}, status=400)
            otp.is_used = True
            otp.save()
            user.set_password(password)
            user.save()
            return Response({'message': 'Password reset successfully.'})
        except (User.DoesNotExist, OTPCode.DoesNotExist):
            return Response({'error': 'Invalid OTP.'}, status=400)


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user

    def put(self, request, *args, **kwargs):
        ser = UpdateProfileSerializer(request.user, data=request.data, partial=True)
        if ser.is_valid():
            ser.save()
            return Response(UserSerializer(request.user, context={'request': request}).data)
        return Response(ser.errors, status=400)

    patch = put


class UpdateFCMTokenView(APIView):
    def post(self, request):
        token = request.data.get('fcm_token', '')
        request.user.fcm_token = token
        request.user.save(update_fields=['fcm_token'])
        return Response({'message': 'FCM token updated.'})


class UpdateStatusView(APIView):
    def post(self, request):
        new_status = request.data.get('status', 'online')
        if new_status not in ['online', 'idle', 'dnd', 'offline']:
            return Response({'error': 'Invalid status.'}, status=400)
        request.user.status = new_status
        request.user.custom_status = request.data.get('custom_status', request.user.custom_status)
        request.user.save(update_fields=['status', 'custom_status'])
        return Response({'status': new_status})


class ChangePasswordView(APIView):
    def post(self, request):
        ser = ChangePasswordSerializer(data=request.data, context={'request': request})
        if ser.is_valid():
            ser.save()
            return Response({'message': 'Password changed.'})
        return Response(ser.errors, status=400)


class SearchUsersView(APIView):
    def get(self, request):
        q = request.query_params.get('q', '')
        if len(q) < 2:
            return Response([])
        from .serializers import UserMiniSerializer
        users = User.objects.filter(username__icontains=q).exclude(id=request.user.id)[:10]
        return Response(UserMiniSerializer(users, many=True, context={'request': request}).data)
