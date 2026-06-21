from django.urls import path
from . import views

urlpatterns = [
    # Servers
    path('servers/',                          views.ServerListCreateView.as_view()),
    path('servers/public/',                   views.PublicServerListView.as_view()),
    path('servers/<uuid:pk>/',                views.ServerDetailView.as_view()),
    path('servers/<uuid:pk>/members/',        views.ServerMembersView.as_view()),
    path('servers/<uuid:pk>/leave/',          views.LeaveServerView.as_view()),
    path('servers/join/<str:invite_code>/',   views.JoinServerView.as_view()),

    # Channels
    path('servers/<uuid:server_pk>/channels/',    views.ChannelListCreateView.as_view()),
    path('channels/<uuid:pk>/',                   views.ChannelDetailView.as_view()),
    path('channels/<uuid:channel_pk>/messages/',  views.ChannelMessageListView.as_view()),
    path('channels/<uuid:channel_pk>/send/',      views.SendMessageView.as_view()),
    path('channels/<uuid:channel_pk>/pinned/',    views.PinnedMessagesView.as_view()),

    # Messages
    path('messages/<uuid:pk>/',          views.MessageDetailView.as_view()),
    path('messages/<uuid:pk>/pin/',      views.PinMessageView.as_view()),

    # Direct Messages
    path('dm/',                          views.DMRoomListView.as_view()),
    path('dm/create/',                   views.CreateDMView.as_view()),
    path('dm/<uuid:room_pk>/messages/',  views.DMMessageListView.as_view()),
    path('dm/<uuid:room_pk>/send/',      views.SendDMMessageView.as_view()),
]
