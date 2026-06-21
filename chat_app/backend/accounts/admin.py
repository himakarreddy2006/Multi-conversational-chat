from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, OTPCode


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    list_display   = ('email', 'username', 'display_name', 'status', 'is_verified', 'is_staff', 'date_joined')
    search_fields  = ('email', 'username', 'display_name')
    list_filter    = ('status', 'is_verified', 'is_staff', 'is_active')
    ordering       = ('-date_joined',)

    fieldsets = (
        (None,              {'fields': ('email', 'password')}),
        ('Profile',         {'fields': ('username', 'display_name', 'avatar', 'bio', 'fcm_token')}),
        ('Status',          {'fields': ('status', 'custom_status', 'last_seen')}),
        ('Permissions',     {'fields': ('is_active', 'is_verified', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields':  ('email', 'username', 'password1', 'password2'),
        }),
    )


@admin.register(OTPCode)
class OTPCodeAdmin(admin.ModelAdmin):
    list_display  = ('user', 'code', 'purpose', 'created_at', 'is_used')
    list_filter   = ('purpose', 'is_used')
    search_fields = ('user__email',)
    readonly_fields = ('created_at',)
