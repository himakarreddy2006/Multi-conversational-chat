from django.shortcuts import render, redirect
from django.contrib.auth import login, logout, authenticate, get_user_model
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.views.decorators.http import require_http_methods

from .forms import (
    SignUpForm, LoginForm, ProfileForm,
    ForgotPasswordForm, OTPVerifyForm, SetNewPasswordForm,
)
from .models import OTPCode
from .utils import send_otp

User = get_user_model()


# ─── SIGN UP ──────────────────────────────────────────────────────────────────
@require_http_methods(['GET', 'POST'])
def signup_view(request):
    if request.user.is_authenticated:
        return redirect('profile')

    form = SignUpForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        user = form.save()
        send_otp(user, OTPCode.PURPOSE_VERIFY)
        request.session['verify_user_id'] = user.pk
        messages.success(request, 'Account created! Please verify your email with the OTP we sent.')
        return redirect('verify_email')

    return render(request, 'auth_app/signup.html', {'form': form})


# ─── OTP VERIFY (email verification after signup) ────────────────────────────
@require_http_methods(['GET', 'POST'])
def verify_email_view(request):
    user_id = request.session.get('verify_user_id')
    if not user_id:
        return redirect('signup')

    form = OTPVerifyForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        code = form.cleaned_data['otp']
        try:
            otp = OTPCode.objects.get(
                user_id=user_id, code=code,
                purpose=OTPCode.PURPOSE_VERIFY, is_used=False
            )
            if otp.is_expired():
                messages.error(request, 'OTP has expired. Please request a new one.')
            else:
                otp.is_used = True
                otp.save()
                user = otp.user
                user.is_verified = True
                user.save()
                login(request, user, backend='django.contrib.auth.backends.ModelBackend')
                del request.session['verify_user_id']
                messages.success(request, 'Email verified! Welcome aboard 🎉')
                return redirect('profile')
        except OTPCode.DoesNotExist:
            messages.error(request, 'Invalid OTP. Please try again.')

    return render(request, 'auth_app/verify_email.html', {'form': form})


@require_http_methods(['POST'])
def resend_otp_view(request):
    user_id = request.session.get('verify_user_id') or request.session.get('reset_user_id')
    if not user_id:
        return redirect('login')
    try:
        user = User.objects.get(pk=user_id)
        purpose = OTPCode.PURPOSE_RESET if request.session.get('reset_user_id') else OTPCode.PURPOSE_VERIFY
        send_otp(user, purpose)
        messages.success(request, 'A new OTP has been sent to your email.')
    except User.DoesNotExist:
        messages.error(request, 'User not found.')
    return redirect(request.META.get('HTTP_REFERER', 'login'))


# ─── LOGIN ────────────────────────────────────────────────────────────────────
@require_http_methods(['GET', 'POST'])
def login_view(request):
    if request.user.is_authenticated:
        return redirect('profile')

    form = LoginForm(request, data=request.POST or None)
    if request.method == 'POST' and form.is_valid():
        user = form.get_user()
        login(request, user)
        messages.success(request, f'Welcome back, {user.first_name or user.email}!')
        return redirect(request.GET.get('next', 'profile'))

    return render(request, 'auth_app/login.html', {'form': form})


# ─── LOGOUT ───────────────────────────────────────────────────────────────────
def logout_view(request):
    logout(request)
    messages.info(request, 'You have been logged out.')
    return redirect('login')


# ─── PROFILE ──────────────────────────────────────────────────────────────────
@login_required
@require_http_methods(['GET', 'POST'])
def profile_view(request):
    form = ProfileForm(request.POST or None, request.FILES or None, instance=request.user)
    if request.method == 'POST' and form.is_valid():
        form.save()
        messages.success(request, 'Profile updated successfully.')
        return redirect('profile')

    return render(request, 'auth_app/profile.html', {'form': form})


# ─── FORGOT PASSWORD ──────────────────────────────────────────────────────────
@require_http_methods(['GET', 'POST'])
def forgot_password_view(request):
    form = ForgotPasswordForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        email = form.cleaned_data['email']
        user  = User.objects.get(email=email)
        send_otp(user, OTPCode.PURPOSE_RESET)
        request.session['reset_user_id'] = user.pk
        messages.success(request, f'OTP sent to {email}. Check your inbox.')
        return redirect('reset_otp_verify')

    return render(request, 'auth_app/forgot_password.html', {'form': form})


# ─── RESET OTP VERIFY ─────────────────────────────────────────────────────────
@require_http_methods(['GET', 'POST'])
def reset_otp_verify_view(request):
    user_id = request.session.get('reset_user_id')
    if not user_id:
        return redirect('forgot_password')

    form = OTPVerifyForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        code = form.cleaned_data['otp']
        try:
            otp = OTPCode.objects.get(
                user_id=user_id, code=code,
                purpose=OTPCode.PURPOSE_RESET, is_used=False
            )
            if otp.is_expired():
                messages.error(request, 'OTP expired. Please request a new one.')
            else:
                otp.is_used = True
                otp.save()
                request.session['reset_verified'] = True
                return redirect('set_new_password')
        except OTPCode.DoesNotExist:
            messages.error(request, 'Invalid OTP.')

    return render(request, 'auth_app/reset_otp_verify.html', {'form': form})


# ─── SET NEW PASSWORD ─────────────────────────────────────────────────────────
@require_http_methods(['GET', 'POST'])
def set_new_password_view(request):
    if not (request.session.get('reset_user_id') and request.session.get('reset_verified')):
        return redirect('forgot_password')

    form = SetNewPasswordForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        user = User.objects.get(pk=request.session['reset_user_id'])
        user.set_password(form.cleaned_data['password1'])
        user.save()
        del request.session['reset_user_id']
        del request.session['reset_verified']
        messages.success(request, 'Password reset successfully. Please log in.')
        return redirect('login')

    return render(request, 'auth_app/set_new_password.html', {'form': form})
