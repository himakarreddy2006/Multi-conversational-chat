from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.contrib.auth import get_user_model
from django.db.models import Q
from django.shortcuts import get_object_or_404

from .models import (Server, ServerMember, Category, Channel,
                     DirectMessageRoom, Message, Attachment, PinnedMessage)
from .serializers import (ServerSerializer, ServerCreateSerializer, ServerMemberSerializer,
                           CategorySerializer, ChannelSerializer, MessageSerializer,
                           DirectMessageRoomSerializer)
from .permissions import IsServerMember, IsServerAdmin, IsMessageAuthor

User = get_user_model()


# ── Servers ───────────────────────────────────────────────────────────────────
class ServerListCreateView(generics.ListCreateAPIView):
    def get_serializer_class(self):
        return ServerCreateSerializer if self.request.method == 'POST' else ServerSerializer

    def get_queryset(self):
        return Server.objects.filter(members=self.request.user)

    def perform_create(self, serializer):
        server = serializer.save(owner=self.request.user)
        ServerMember.objects.create(server=server, user=self.request.user, role=ServerMember.ROLE_OWNER)
        # Default general channel
        cat = Category.objects.create(server=server, name='Text Channels', position=0)
        Channel.objects.create(server=server, category=cat, name='general', position=0)

    def get_serializer_context(self):
        return {'request': self.request}


class ServerDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ServerSerializer
    permission_classes = [permissions.IsAuthenticated, IsServerMember]

    def get_queryset(self):
        return Server.objects.filter(members=self.request.user)

    def get_serializer_context(self):
        return {'request': self.request}


class JoinServerView(APIView):
    def post(self, request, invite_code):
        server = get_object_or_404(Server, invite_code=invite_code)
        if server.members.filter(id=request.user.id).exists():
            return Response({'error': 'Already a member.'}, status=400)
        ServerMember.objects.create(server=server, user=request.user)
        return Response(ServerSerializer(server, context={'request': request}).data)


class LeaveServerView(APIView):
    def post(self, request, pk):
        server = get_object_or_404(Server, pk=pk)
        if server.owner == request.user:
            return Response({'error': 'Owner cannot leave. Transfer ownership first.'}, status=400)
        ServerMember.objects.filter(server=server, user=request.user).delete()
        return Response({'message': 'Left server.'})


class ServerMembersView(generics.ListAPIView):
    serializer_class = ServerMemberSerializer
    permission_classes = [permissions.IsAuthenticated, IsServerMember]

    def get_queryset(self):
        server = get_object_or_404(Server, pk=self.kwargs['pk'])
        return ServerMember.objects.filter(server=server).select_related('user')


class PublicServerListView(generics.ListAPIView):
    serializer_class = ServerSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        q = self.request.query_params.get('q', '')
        qs = Server.objects.filter(is_public=True)
        if q:
            qs = qs.filter(name__icontains=q)
        return qs

    def get_serializer_context(self):
        return {'request': self.request}


# ── Channels ──────────────────────────────────────────────────────────────────
class ChannelListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsServerMember]

    def get(self, request, server_pk):
        server = get_object_or_404(Server, pk=server_pk)
        cats   = Category.objects.filter(server=server).prefetch_related('channels')
        return Response(CategorySerializer(cats, many=True).data)

    def post(self, request, server_pk):
        server = get_object_or_404(Server, pk=server_pk)
        ser    = ChannelSerializer(data=request.data)
        if ser.is_valid():
            ser.save(server=server)
            return Response(ser.data, status=201)
        return Response(ser.errors, status=400)


class ChannelDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class   = ChannelSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Channel.objects.filter(server__members=self.request.user)


# ── Messages ──────────────────────────────────────────────────────────────────
class ChannelMessageListView(generics.ListAPIView):
    serializer_class   = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        channel = get_object_or_404(Channel, pk=self.kwargs['channel_pk'],
                                    server__members=self.request.user)
        qs = Message.objects.filter(channel=channel, is_deleted=False)\
                            .select_related('author', 'reply_to__author')\
                            .prefetch_related('attachments', 'reactions')
        # Search support
        q = self.request.query_params.get('q')
        if q:
            qs = qs.filter(content__icontains=q)
        return qs.order_by('-created_at')

    def get_serializer_context(self):
        return {'request': self.request}


class SendMessageView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, channel_pk):
        channel  = get_object_or_404(Channel, pk=channel_pk, server__members=request.user)
        content  = request.data.get('content', '').strip()
        reply_id = request.data.get('reply_to')
        files    = request.FILES.getlist('files')

        if not content and not files:
            return Response({'error': 'Message cannot be empty.'}, status=400)

        msg = Message.objects.create(
            author=request.user,
            channel=channel,
            content=content,
            reply_to=Message.objects.filter(id=reply_id).first() if reply_id else None,
        )

        for f in files:
            ext = f.name.split('.')[-1].lower()
            ftype = 'image' if ext in ['jpg','jpeg','png','gif','webp'] else \
                    'video' if ext in ['mp4','webm','mov'] else 'file'
            Attachment.objects.create(
                message=msg, file=f,
                filename=f.name, file_type=ftype, file_size=f.size
            )

        serializer = MessageSerializer(msg, context={'request': request})
        return Response(serializer.data, status=201)


class MessageDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        msg = get_object_or_404(Message, pk=pk, author=request.user, is_deleted=False)
        msg.content   = request.data.get('content', msg.content)
        msg.is_edited = True
        msg.save()
        return Response(MessageSerializer(msg, context={'request': request}).data)

    def delete(self, request, pk):
        msg = get_object_or_404(Message, pk=pk)
        # Author OR server admin can delete
        server = msg.channel.server if msg.channel else None
        is_admin = server and ServerMember.objects.filter(
            server=server, user=request.user, role__in=['owner','admin','moderator']
        ).exists()
        if msg.author != request.user and not is_admin:
            return Response({'error': 'Permission denied.'}, status=403)
        msg.is_deleted = True
        msg.content    = ''
        msg.save()
        return Response(status=204)


class PinMessageView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        msg     = get_object_or_404(Message, pk=pk)
        channel = msg.channel
        PinnedMessage.objects.get_or_create(message=msg, channel=channel, defaults={'pinned_by': request.user})
        return Response({'message': 'Pinned.'})

    def delete(self, request, pk):
        PinnedMessage.objects.filter(message_id=pk).delete()
        return Response(status=204)


class PinnedMessagesView(generics.ListAPIView):
    serializer_class   = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        channel = get_object_or_404(Channel, pk=self.kwargs['channel_pk'])
        return Message.objects.filter(pinned__channel=channel, is_deleted=False)

    def get_serializer_context(self):
        return {'request': self.request}


# ── Direct Messages ───────────────────────────────────────────────────────────
class DMRoomListView(generics.ListAPIView):
    serializer_class   = DirectMessageRoomSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return DirectMessageRoom.objects.filter(
            participants=self.request.user
        ).prefetch_related('participants', 'messages').order_by('-messages__created_at').distinct()

    def get_serializer_context(self):
        return {'request': self.request}


class CreateDMView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user_ids   = request.data.get('user_ids', [])
        is_group   = len(user_ids) > 1
        group_name = request.data.get('name', '')

        users = User.objects.filter(id__in=user_ids)
        if not users.exists():
            return Response({'error': 'No valid users.'}, status=400)

        # For 1-on-1, reuse existing room
        if not is_group and users.count() == 1:
            other = users.first()
            existing = DirectMessageRoom.objects.filter(
                participants=request.user, is_group=False
            ).filter(participants=other)
            if existing.exists():
                return Response(DirectMessageRoomSerializer(
                    existing.first(), context={'request': request}).data)

        room = DirectMessageRoom.objects.create(
            is_group=is_group,
            name=group_name,
            created_by=request.user
        )
        room.participants.add(request.user, *users)
        return Response(DirectMessageRoomSerializer(room, context={'request': request}).data, status=201)


class DMMessageListView(generics.ListAPIView):
    serializer_class   = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        room = get_object_or_404(DirectMessageRoom, pk=self.kwargs['room_pk'],
                                 participants=self.request.user)
        qs = Message.objects.filter(dm_room=room, is_deleted=False)\
                            .select_related('author', 'reply_to__author')\
                            .prefetch_related('attachments', 'reactions')
        q = self.request.query_params.get('q')
        if q:
            qs = qs.filter(content__icontains=q)
        return qs.order_by('-created_at')

    def get_serializer_context(self):
        return {'request': self.request}


class SendDMMessageView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, room_pk):
        room    = get_object_or_404(DirectMessageRoom, pk=room_pk, participants=request.user)
        content = request.data.get('content', '').strip()
        files   = request.FILES.getlist('files')
        if not content and not files:
            return Response({'error': 'Empty message.'}, status=400)

        msg = Message.objects.create(author=request.user, dm_room=room, content=content)
        for f in files:
            ext   = f.name.split('.')[-1].lower()
            ftype = 'image' if ext in ['jpg','jpeg','png','gif','webp'] else \
                    'video' if ext in ['mp4','webm','mov'] else 'file'
            Attachment.objects.create(message=msg, file=f,
                                      filename=f.name, file_type=ftype, file_size=f.size)

        return Response(MessageSerializer(msg, context={'request': request}).data, status=201)
