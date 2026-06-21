from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings
from .models import OTPCode


def send_otp(user, purpose: str) -> OTPCode:
    """Create an OTP record and email it to the user."""
    # Invalidate previous unused OTPs of same purpose
    OTPCode.objects.filter(user=user, purpose=purpose, is_used=False).update(is_used=True)

    otp = OTPCode.objects.create(user=user, purpose=purpose)

    subject_map = {
        OTPCode.PURPOSE_VERIFY: 'Verify your email — AuthApp',
        OTPCode.PURPOSE_RESET:  'Password reset OTP — AuthApp',
    }

    subject = subject_map.get(purpose, 'Your OTP Code')
    message = (
        f"Hi {user.first_name or user.email},\n\n"
        f"Your OTP code is: {otp.code}\n\n"
        f"This code expires in {settings.OTP_EXPIRY_MINUTES} minutes. "
        f"Do not share it with anyone.\n\n"
        f"— AuthApp Team"
    )

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
    return otp
