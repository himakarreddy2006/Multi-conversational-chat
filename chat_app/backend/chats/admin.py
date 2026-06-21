from django.contrib import admin
from .models import Server, ServerMember, Category, Channel, DirectMessageRoom, Message, Attachment, Reaction, ReadReceipt, PinnedMessage


@admin.register(Server)
class ServerAdmin(admin.ModelAdmin):
    list_display  = ('name', 'owner', 'is_public', 'created_at')
    search_fields = ('name', 'owner__email')
    list_filter   = ('is_public',)
    readonly_fields = ('invite_code',)


@admin.register(ServerMember)
class ServerMemberAdmin(admin.ModelAdmin):
    list_display  = ('user', 'server', 'role', 'joined_at')
    list_filter   = ('role',)
    search_fields = ('user__email', 'server__name')


@admin.register(Channel)
class ChannelAdmin(admin.ModelAdmin):
    list_display  = ('name', 'server', 'kind', 'position')
    list_filter   = ('kind',)
    search_fields = ('name', 'server__name')


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display  = ('author', 'content_preview', 'channel', 'is_deleted', 'created_at')
    list_filter   = ('is_deleted', 'is_edited')
    search_fields = ('author__email', 'content')
    readonly_fields = ('created_at', 'updated_at')

    def content_preview(self, obj):
        return obj.content[:60] if obj.content else '(deleted)'
    content_preview.short_description = 'Content'


@admin.register(DirectMessageRoom)
class DMRoomAdmin(admin.ModelAdmin):
    list_display = ('id', 'is_group', 'name', 'created_at')
    filter_horizontal = ('participants',)


admin.site.register(Category)
admin.site.register(Attachment)
admin.site.register(Reaction)
admin.site.register(ReadReceipt)
admin.site.register(PinnedMessage)
