import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone
from django.conf import settings


class ChatConsumer(AsyncWebsocketConsumer):
    """
    Handles WebSocket connections for a single channel or DM room.
    Group name pattern:
      channel_<uuid>   — server text channel
      dm_<uuid>        — direct message room
    """

    async def connect(self):
        self.user = self.scope['user']
        if not self.user or not self.user.is_authenticated:
            await self.close()
            return

        self.room_type = self.scope['url_route']['kwargs'].get('room_type', 'channel')
        self.room_id   = self.scope['url_route']['kwargs']['room_id']
        self.room_group = f'{self.room_type}_{self.room_id}'

        # Verify access
        has_access = await self.check_access()
        if not has_access:
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group, self.channel_name)
        await self.accept()

        # Mark user online
        await self.set_user_status('online')

        # Broadcast presence
        await self.channel_layer.group_send(self.room_group, {
            'type': 'user_presence',
            'user_id': str(self.user.id),
            'username': self.user.username,
            'status': 'online',
        })

    async def disconnect(self, code):
        if hasattr(self, 'room_group'):
            await self.channel_layer.group_discard(self.room_group, self.channel_name)
            await self.set_user_status('offline')
            await self.channel_layer.group_send(self.room_group, {
                'type': 'user_presence',
                'user_id': str(self.user.id),
                'username': self.user.username,
                'status': 'offline',
            })

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            return

        action = data.get('type')

        if action == 'message.send':
            await self.handle_send_message(data)
        elif action == 'message.edit':
            await self.handle_edit_message(data)
        elif action == 'message.delete':
            await self.handle_delete_message(data)
        elif action == 'message.reaction':
            await self.handle_reaction(data)
        elif action == 'typing.start':
            await self.broadcast_typing(data, typing=True)
        elif action == 'typing.stop':
            await self.broadcast_typing(data, typing=False)
        elif action == 'read.update':
            await self.handle_read_receipt(data)

    # ── Send Message ─────────────────────────────────────
    async def handle_send_message(self, data):
        content  = data.get('content', '').strip()
        reply_to = data.get('reply_to')
        if not content:
            return

        message = await self.save_message(content, reply_to)
        if not message:
            return

        payload = await self.serialize_message(message)
        await self.channel_layer.group_send(self.room_group, {
            'type': 'chat_message',
            'message': payload,
        })

        # Trigger push notifications via Celery
        await self.trigger_notifications(message)

    # ── Edit Message ─────────────────────────────────────
    async def handle_edit_message(self, data):
        msg_id  = data.get('message_id')
        content = data.get('content', '').strip()
        if not msg_id or not content:
            return
        message = await self.edit_message(msg_id, content)
        if message:
            payload = await self.serialize_message(message)
            await self.channel_layer.group_send(self.room_group, {
                'type': 'message_edited',
                'message': payload,
            })

    # ── Delete Message ────────────────────────────────────
    async def handle_delete_message(self, data):
        msg_id = data.get('message_id')
        if not msg_id:
            return
        deleted = await self.delete_message(msg_id)
        if deleted:
            await self.channel_layer.group_send(self.room_group, {
                'type': 'message_deleted',
                'message_id': msg_id,
            })

    # ── Reaction ──────────────────────────────────────────
    async def handle_reaction(self, data):
        msg_id = data.get('message_id')
        emoji  = data.get('emoji', '')
        action = data.get('action', 'add')   # add | remove
        if not msg_id or not emoji:
            return
        result = await self.toggle_reaction(msg_id, emoji, action)
        if result:
            await self.channel_layer.group_send(self.room_group, {
                'type': 'reaction_update',
                'message_id': msg_id,
                'emoji': emoji,
                'action': action,
                'user_id': str(self.user.id),
                'username': self.user.username,
            })

    # ── Typing ────────────────────────────────────────────
    async def broadcast_typing(self, data, typing: bool):
        await self.channel_layer.group_send(self.room_group, {
            'type': 'typing_indicator',
            'user_id':  str(self.user.id),
            'username': self.user.username,
            'typing':   typing,
        })

    # ── Read Receipt ──────────────────────────────────────
    async def handle_read_receipt(self, data):
        msg_id = data.get('message_id')
        if msg_id:
            await self.update_read_receipt(msg_id)
            await self.channel_layer.group_send(self.room_group, {
                'type': 'read_receipt',
                'user_id':    str(self.user.id),
                'message_id': msg_id,
            })

    # ── Group message handlers (send to WS) ──────────────
    async def chat_message(self, event):
        await self.send(text_data=json.dumps({'type': 'message.new', **event}))

    async def message_edited(self, event):
        await self.send(text_data=json.dumps({'type': 'message.edited', **event}))

    async def message_deleted(self, event):
        await self.send(text_data=json.dumps({'type': 'message.deleted', **event}))

    async def reaction_update(self, event):
        await self.send(text_data=json.dumps({'type': 'reaction.update', **event}))

    async def typing_indicator(self, event):
        if event['user_id'] != str(self.user.id):
            await self.send(text_data=json.dumps({'type': 'typing', **event}))

    async def read_receipt(self, event):
        await self.send(text_data=json.dumps({'type': 'read.receipt', **event}))

    async def user_presence(self, event):
        await self.send(text_data=json.dumps({'type': 'presence', **event}))

    # ── DB helpers ───────────────────────────────────────
    @database_sync_to_async
    def check_access(self):
        from .models import Channel, DirectMessageRoom
        try:
            if self.room_type == 'channel':
                ch = Channel.objects.select_related('server').get(id=self.room_id)
                return ch.server.members.filter(id=self.user.id).exists()
            else:
                room = DirectMessageRoom.objects.get(id=self.room_id)
                return room.participants.filter(id=self.user.id).exists()
        except Exception:
            return False

    @database_sync_to_async
    def save_message(self, content, reply_to_id=None):
        from .models import Channel, DirectMessageRoom, Message
        try:
            kwargs = {'author': self.user, 'content': content}
            if reply_to_id:
                try:
                    kwargs['reply_to'] = Message.objects.get(id=reply_to_id)
                except Message.DoesNotExist:
                    pass
            if self.room_type == 'channel':
                kwargs['channel'] = Channel.objects.get(id=self.room_id)
            else:
                kwargs['dm_room'] = DirectMessageRoom.objects.get(id=self.room_id)
            return Message.objects.create(**kwargs)
        except Exception:
            return None

    @database_sync_to_async
    def edit_message(self, msg_id, content):
        from .models import Message
        try:
            msg = Message.objects.get(id=msg_id, author=self.user, is_deleted=False)
            msg.content   = content
            msg.is_edited = True
            msg.save()
            return msg
        except Message.DoesNotExist:
            return None

    @database_sync_to_async
    def delete_message(self, msg_id):
        from .models import Message
        try:
            msg = Message.objects.get(id=msg_id, author=self.user)
            msg.is_deleted = True
            msg.content    = ''
            msg.save()
            return True
        except Message.DoesNotExist:
            return False

    @database_sync_to_async
    def toggle_reaction(self, msg_id, emoji, action):
        from .models import Message, Reaction
        try:
            msg = Message.objects.get(id=msg_id)
            if action == 'add':
                Reaction.objects.get_or_create(message=msg, user=self.user, emoji=emoji)
            else:
                Reaction.objects.filter(message=msg, user=self.user, emoji=emoji).delete()
            return True
        except Message.DoesNotExist:
            return False

    @database_sync_to_async
    def update_read_receipt(self, msg_id):
        from .models import Message, ReadReceipt, Channel, DirectMessageRoom
        try:
            msg = Message.objects.get(id=msg_id)
            kwargs = {'user': self.user, 'defaults': {'last_read': msg}}
            if self.room_type == 'channel':
                kwargs['channel'] = Channel.objects.get(id=self.room_id)
            else:
                kwargs['dm_room'] = DirectMessageRoom.objects.get(id=self.room_id)
            ReadReceipt.objects.update_or_create(**kwargs)
        except Exception:
            pass

    @database_sync_to_async
    def set_user_status(self, status):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        User.objects.filter(id=self.user.id).update(status=status, last_seen=timezone.now())

    @database_sync_to_async
    def serialize_message(self, message):
        from .serializers import MessageSerializer
        return MessageSerializer(message).data

    @database_sync_to_async
    def trigger_notifications(self, message):
        from notifications.tasks import send_push_notification_task
        if self.room_type == 'channel':
            from .models import Channel
            ch = Channel.objects.select_related('server').prefetch_related('server__members').get(id=self.room_id)
            recipient_ids = list(
                ch.server.members.exclude(id=self.user.id).values_list('id', flat=True)
            )
        else:
            from .models import DirectMessageRoom
            room = DirectMessageRoom.objects.get(id=self.room_id)
            recipient_ids = list(room.participants.exclude(id=self.user.id).values_list('id', flat=True))

        for rid in recipient_ids:
            send_push_notification_task.delay(
                recipient_id=rid,
                title=f'{self.user.username}',
                body=message.content[:100] if message.content else '📎 Attachment',
            )
