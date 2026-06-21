from rest_framework import serializers
from .models import Server, ServerMember, Category, Channel, DirectMessageRoom, Message, Attachment, Reaction, PinnedMessage
from accounts.serializers import UserMiniSerializer
from django.contrib.auth import get_user_model

User = get_user_model()


class AttachmentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model  = Attachment
        fields = ['id', 'url', 'filename', 'file_type', 'file_size']

    def get_url(self, obj):
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.file.url)
        return obj.file.url


class ReactionSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Reaction
        fields = ['id', 'emoji', 'user_id']


class MessageSerializer(serializers.ModelSerializer):
    author      = UserMiniSerializer(read_only=True)
    attachments = AttachmentSerializer(many=True, read_only=True)
    reactions   = ReactionSerializer(many=True, read_only=True)
    reply_to    = serializers.SerializerMethodField()

    class Meta:
        model  = Message
        fields = ['id', 'author', 'content', 'is_edited', 'is_deleted',
                  'reply_to', 'attachments', 'reactions', 'created_at', 'updated_at']

    def get_reply_to(self, obj):
        if obj.reply_to:
            return {
                'id':      str(obj.reply_to.id),
                'content': obj.reply_to.content[:100],
                'author':  obj.reply_to.author.username if obj.reply_to.author else 'Deleted',
            }
        return None


class ChannelSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Channel
        fields = ['id', 'name', 'topic', 'kind', 'position', 'is_nsfw', 'created_at']


class CategorySerializer(serializers.ModelSerializer):
    channels = ChannelSerializer(many=True, read_only=True)

    class Meta:
        model  = Category
        fields = ['id', 'name', 'position', 'channels']


class ServerMemberSerializer(serializers.ModelSerializer):
    user = UserMiniSerializer(read_only=True)

    class Meta:
        model  = ServerMember
        fields = ['id', 'user', 'role', 'nickname', 'joined_at']


class ServerSerializer(serializers.ModelSerializer):
    owner       = UserMiniSerializer(read_only=True)
    categories  = CategorySerializer(many=True, read_only=True)
    member_count = serializers.SerializerMethodField()
    icon_url    = serializers.SerializerMethodField()
    is_member   = serializers.SerializerMethodField()

    class Meta:
        model  = Server
        fields = ['id', 'name', 'description', 'icon_url', 'owner',
                  'categories', 'member_count', 'invite_code', 'is_public', 'is_member', 'created_at']

    def get_member_count(self, obj):
        return obj.members.count()

    def get_icon_url(self, obj):
        request = self.context.get('request')
        if obj.icon and request:
            return request.build_absolute_uri(obj.icon.url)
        return None

    def get_is_member(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.members.filter(id=request.user.id).exists()
        return False


class ServerCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Server
        fields = ['name', 'description', 'icon', 'is_public']


class DirectMessageRoomSerializer(serializers.ModelSerializer):
    participants  = UserMiniSerializer(many=True, read_only=True)
    last_message  = serializers.SerializerMethodField()
    unread_count  = serializers.SerializerMethodField()

    class Meta:
        model  = DirectMessageRoom
        fields = ['id', 'participants', 'is_group', 'name', 'last_message', 'unread_count', 'created_at']

    def get_last_message(self, obj):
        msg = obj.messages.filter(is_deleted=False).last()
        if msg:
            return {
                'id':         str(msg.id),
                'content':    msg.content[:80],
                'author':     msg.author.username if msg.author else '',
                'created_at': msg.created_at.isoformat(),
            }
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if not request:
            return 0
        from .models import ReadReceipt
        try:
            receipt = ReadReceipt.objects.get(user=request.user, dm_room=obj)
            return obj.messages.filter(
                created_at__gt=receipt.read_at, is_deleted=False
            ).exclude(author=request.user).count()
        except ReadReceipt.DoesNotExist:
            return obj.messages.filter(is_deleted=False).exclude(author=request.user).count()
