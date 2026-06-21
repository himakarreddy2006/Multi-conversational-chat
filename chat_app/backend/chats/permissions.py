from rest_framework.permissions import BasePermission
from .models import ServerMember


class IsServerMember(BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.members.filter(id=request.user.id).exists()


class IsServerAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        return ServerMember.objects.filter(
            server=obj, user=request.user,
            role__in=[ServerMember.ROLE_OWNER, ServerMember.ROLE_ADMIN]
        ).exists()


class IsMessageAuthor(BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.author == request.user
