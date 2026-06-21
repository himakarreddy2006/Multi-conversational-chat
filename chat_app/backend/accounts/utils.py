from django.core.mail import send_mail
from django.conf import settings
from .models import OTPCode


def send_otp_email(user, purpose: str) -> OTPCode:
    OTPCode.objects.filter(user=user, purpose=purpose, is_used=False).update(is_used=True)
    otp = OTPCode.objects.create(user=user, purpose=purpose)
    subjects = {
        OTPCode.PURPOSE_VERIFY: 'Verify your ChatApp email',
        OTPCode.PURPOSE_RESET:  'ChatApp password reset OTP',
    }
    message = (
        f"Hi {user.display_name or user.username},\n\n"
        f"Your OTP: {otp.code}\n\n"
        f"Expires in {settings.OTP_EXPIRY_MINUTES} minutes. Never share this code.\n\n"
        f"— ChatApp Team"
    )
    send_mail(subjects.get(purpose, 'Your OTP'), message,
              settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
    return otp
