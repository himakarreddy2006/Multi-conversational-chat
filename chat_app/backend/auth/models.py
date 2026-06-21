from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone
import random, string


class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)


class CustomUser(AbstractBaseUser, PermissionsMixin):
    email        = models.EmailField(unique=True)
    first_name   = models.CharField(max_length=50, blank=True)
    last_name    = models.CharField(max_length=50, blank=True)
    avatar       = models.ImageField(upload_to='avatars/', blank=True, null=True)
    bio          = models.TextField(blank=True)
    phone        = models.CharField(max_length=20, blank=True)
    is_active    = models.BooleanField(default=True)
    is_staff     = models.BooleanField(default=False)
    is_verified  = models.BooleanField(default=False)   # email OTP verified
    date_joined  = models.DateTimeField(default=timezone.now)

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = []

    objects = CustomUserManager()

    def __str__(self):
        return self.email

    @property
    def full_name(self):
        return f'{self.first_name} {self.last_name}'.strip() or self.email


def _otp_code():
    return ''.join(random.choices(string.digits, k=6))


class OTPCode(models.Model):
    """Stores a 6-digit OTP for email verification / password reset."""
    PURPOSE_VERIFY   = 'verify'
    PURPOSE_RESET    = 'reset'
    PURPOSE_CHOICES  = [(PURPOSE_VERIFY, 'Email Verify'), (PURPOSE_RESET, 'Password Reset')]

    user       = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='otps')
    code       = models.CharField(max_length=6, default=_otp_code)
    purpose    = models.CharField(max_length=10, choices=PURPOSE_CHOICES, default=PURPOSE_VERIFY)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used    = models.BooleanField(default=False)

    def is_expired(self):
        from django.conf import settings
        expiry = getattr(settings, 'OTP_EXPIRY_MINUTES', 10)
        return (timezone.now() - self.created_at).total_seconds() > expiry * 60

    def __str__(self):
        return f'{self.user.email} — {self.purpose} — {self.code}'
