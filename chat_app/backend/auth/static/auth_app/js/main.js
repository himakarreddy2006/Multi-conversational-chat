/* ── Password Toggle ─────────────────────────────────── */
document.querySelectorAll('.toggle-pwd').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = btn.previousElementSibling;
    const isText = input.type === 'text';
    input.type = isText ? 'password' : 'text';
    btn.innerHTML = isText
      ? `<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>`
      : `<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>`;
  });
});

/* ── OTP Countdown Timer ─────────────────────────────── */
const timerEl = document.getElementById('otp-countdown');
if (timerEl) {
  const MINS = parseInt(timerEl.dataset.minutes || '10', 10);
  let remaining = MINS * 60;

  const tick = () => {
    const m = Math.floor(remaining / 60).toString().padStart(2, '0');
    const s = (remaining % 60).toString().padStart(2, '0');
    timerEl.textContent = `${m}:${s}`;
    if (remaining <= 0) {
      timerEl.closest('.otp-timer').innerHTML =
        '<span style="color:var(--danger)">OTP expired.</span> <a href="#" onclick="document.getElementById(\'resend-form\').submit()">Resend</a>';
      return;
    }
    remaining--;
    setTimeout(tick, 1000);
  };
  tick();
}

/* ── OTP Input: auto-jump & only digits ──────────────── */
const otpInput = document.querySelector('.otp-input');
if (otpInput) {
  otpInput.addEventListener('input', e => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
  });
  otpInput.addEventListener('paste', e => {
    const text = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
    e.preventDefault();
    e.target.value = text;
  });
}

/* ── Avatar preview ─────────────────────────────────── */
const avatarInput = document.getElementById('id_avatar');
const avatarPreview = document.getElementById('avatar-preview');
if (avatarInput && avatarPreview) {
  avatarInput.addEventListener('change', () => {
    const file = avatarInput.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = e => {
        avatarPreview.src = e.target.result;
        avatarPreview.style.display = 'block';
        document.getElementById('avatar-placeholder')?.remove();
      };
      reader.readAsDataURL(file);
    }
  });
}

/* ── Dismiss messages ────────────────────────────────── */
document.querySelectorAll('.message').forEach(msg => {
  msg.style.cursor = 'pointer';
  msg.title = 'Click to dismiss';
  msg.addEventListener('click', () => msg.remove());
  setTimeout(() => {
    msg.style.transition = 'opacity .4s';
    msg.style.opacity = '0';
    setTimeout(() => msg.remove(), 400);
  }, 4000);
});

/* ── Form submit loading state ───────────────────────── */
document.querySelectorAll('form').forEach(form => {
  form.addEventListener('submit', () => {
    const btn = form.querySelector('button[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<svg class="spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg> Please wait…`;
    }
  });
});

/* Spinner CSS injected via JS */
const style = document.createElement('style');
style.textContent = `.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`;
document.head.appendChild(style);
