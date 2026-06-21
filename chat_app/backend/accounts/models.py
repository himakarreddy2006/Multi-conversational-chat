from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone
import random, string


class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError('Email required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault('is_staff', True)
        extra.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra)


class CustomUser(AbstractBaseUser, PermissionsMixin):
    email        = models.EmailField(unique=True)
    username     = models.CharField(max_length=32, unique=True)
    display_name = models.CharField(max_length=50, blank=True)
    avatar       = models.ImageField(upload_to='avatars/', blank=True, null=True)
    bio          = models.TextField(blank=True)

    # Discord-like status
    STATUS_ONLINE  = 'online'
    STATUS_IDLE    = 'idle'
    STATUS_DND     = 'dnd'       # Do Not Disturb
    STATUS_OFFLINE = 'offline'
    STATUS_CHOICES = [
        (STATUS_ONLINE,  'Online'),
        (STATUS_IDLE,    'Idle'),
        (STATUS_DND,     'Do Not Disturb'),
        (STATUS_OFFLINE, 'Offline'),
    ]
    status       = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_OFFLINE)
    custom_status = models.CharField(max_length=128, blank=True)  # e.g. "Playing Valorant"

    is_active    = models.BooleanField(default=True)
    is_staff     = models.BooleanField(default=False)
    is_verified  = models.BooleanField(default=False)
    date_joined  = models.DateTimeField(default=timezone.now)
    last_seen    = models.DateTimeField(null=True, blank=True)

    # FCM push notification token
    fcm_token    = models.TextField(blank=True)

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['username']

    objects = CustomUserManager()

    def __str__(self):
        return f'{self.username} ({self.email})'

    @property
    def name(self):
        return self.display_name or self.username


def _otp():
    return ''.join(random.choices(string.digits, k=6))


class OTPCode(models.Model):
    PURPOSE_VERIFY = 'verify'
    PURPOSE_RESET  = 'reset'
    PURPOSE_CHOICES = [(PURPOSE_VERIFY, 'Verify'), (PURPOSE_RESET, 'Reset')]

    user       = models.ForeignKey(CustomUser, on_delete=models.CASCADE)
    code       = models.CharField(max_length=6, default=_otp)
    purpose    = models.CharField(max_length=10, choices=PURPOSE_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used    = models.BooleanField(default=False)

    def is_expired(self):
        from django.conf import settings
        expiry = getattr(settings, 'OTP_EXPIRY_MINUTES', 10)
        return (timezone.now() - self.created_at).total_seconds() > expiry * 60
