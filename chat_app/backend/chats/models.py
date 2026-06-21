from django.db import models
from django.conf import settings
import uuid


class Server(models.Model):
    """Discord-like server (guild)."""
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name        = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    icon        = models.ImageField(upload_to='server_icons/', blank=True, null=True)
    banner      = models.ImageField(upload_to='server_banners/', blank=True, null=True)
    owner       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='owned_servers')
    members     = models.ManyToManyField(settings.AUTH_USER_MODEL, through='ServerMember', related_name='servers')
    invite_code = models.CharField(max_length=10, unique=True, blank=True)
    is_public   = models.BooleanField(default=False)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.invite_code:
            import random, string
            self.invite_code = ''.join(random.choices(string.ascii_letters + string.digits, k=8))
        super().save(*args, **kwargs)


class ServerMember(models.Model):
    ROLE_OWNER  = 'owner'
    ROLE_ADMIN  = 'admin'
    ROLE_MOD    = 'moderator'
    ROLE_MEMBER = 'member'
    ROLE_CHOICES = [
        (ROLE_OWNER, 'Owner'), (ROLE_ADMIN, 'Admin'),
        (ROLE_MOD, 'Moderator'), (ROLE_MEMBER, 'Member'),
    ]
    server    = models.ForeignKey(Server, on_delete=models.CASCADE, related_name='memberships')
    user      = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role      = models.CharField(max_length=10, choices=ROLE_CHOICES, default=ROLE_MEMBER)
    nickname  = models.CharField(max_length=32, blank=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('server', 'user')


class Category(models.Model):
    """Channel category inside a server."""
    server   = models.ForeignKey(Server, on_delete=models.CASCADE, related_name='categories')
    name     = models.CharField(max_length=100)
    position = models.IntegerField(default=0)

    class Meta:
        ordering = ['position']


class Channel(models.Model):
    """Text or voice channel inside a server."""
    TYPE_TEXT  = 'text'
    TYPE_VOICE = 'voice'
    TYPE_CHOICES = [(TYPE_TEXT, 'Text'), (TYPE_VOICE, 'Voice')]

    id       = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    server   = models.ForeignKey(Server, on_delete=models.CASCADE, related_name='channels')
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='channels')
    name     = models.CharField(max_length=100)
    topic    = models.CharField(max_length=1024, blank=True)
    kind     = models.CharField(max_length=5, choices=TYPE_CHOICES, default=TYPE_TEXT)
    position = models.IntegerField(default=0)
    is_nsfw  = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['position']

    def __str__(self):
        return f'#{self.name} ({self.server.name})'


class DirectMessageRoom(models.Model):
    """One-on-one or group DM."""
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    participants = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='dm_rooms')
    is_group     = models.BooleanField(default=False)
    name         = models.CharField(max_length=100, blank=True)   # for group DMs
    icon         = models.ImageField(upload_to='dm_icons/', blank=True, null=True)
    created_by   = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='created_dms')
    created_at   = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name or f'DM {self.id}'


class Message(models.Model):
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author     = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='messages')

    # A message belongs to either a Channel or a DM room
    channel    = models.ForeignKey(Channel, on_delete=models.CASCADE, null=True, blank=True, related_name='messages')
    dm_room    = models.ForeignKey(DirectMessageRoom, on_delete=models.CASCADE, null=True, blank=True, related_name='messages')

    content    = models.TextField(blank=True)
    is_edited  = models.BooleanField(default=False)
    is_deleted = models.BooleanField(default=False)
    reply_to   = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='replies')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f'{self.author}: {self.content[:40]}'


class Attachment(models.Model):
    TYPE_IMAGE = 'image'
    TYPE_FILE  = 'file'
    TYPE_VIDEO = 'video'
    TYPE_CHOICES = [(TYPE_IMAGE, 'Image'), (TYPE_FILE, 'File'), (TYPE_VIDEO, 'Video')]

    message    = models.ForeignKey(Message, on_delete=models.CASCADE, related_name='attachments')
    file       = models.FileField(upload_to='attachments/')
    filename   = models.CharField(max_length=255)
    file_type  = models.CharField(max_length=5, choices=TYPE_CHOICES, default=TYPE_FILE)
    file_size  = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)


class Reaction(models.Model):
    message    = models.ForeignKey(Message, on_delete=models.CASCADE, related_name='reactions')
    user       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    emoji      = models.CharField(max_length=10)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('message', 'user', 'emoji')


class ReadReceipt(models.Model):
    user      = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    channel   = models.ForeignKey(Channel, on_delete=models.CASCADE, null=True, blank=True)
    dm_room   = models.ForeignKey(DirectMessageRoom, on_delete=models.CASCADE, null=True, blank=True)
    last_read = models.ForeignKey(Message, on_delete=models.SET_NULL, null=True, blank=True)
    read_at   = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [('user', 'channel'), ('user', 'dm_room')]


class PinnedMessage(models.Model):
    message    = models.ForeignKey(Message, on_delete=models.CASCADE)
    channel    = models.ForeignKey(Channel, on_delete=models.CASCADE, null=True, blank=True)
    pinned_by  = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    pinned_at  = models.DateTimeField(auto_now_add=True)
