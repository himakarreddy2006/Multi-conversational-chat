from django.urls import path
from . import views

urlpatterns = [
    path('',                  views.login_view,            name='login'),
    path('signup/',           views.signup_view,           name='signup'),
    path('login/',            views.login_view,            name='login'),
    path('logout/',           views.logout_view,           name='logout'),
    path('profile/',          views.profile_view,          name='profile'),

    # OTP email verification (after signup)
    path('verify-email/',     views.verify_email_view,     name='verify_email'),
    path('resend-otp/',       views.resend_otp_view,       name='resend_otp'),

    # Forgot / reset password
    path('forgot-password/',  views.forgot_password_view,  name='forgot_password'),
    path('reset-verify-otp/', views.reset_otp_verify_view, name='reset_otp_verify'),
    path('set-new-password/', views.set_new_password_view, name='set_new_password'),
]
