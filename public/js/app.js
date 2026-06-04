// ============================================================
// public/js/app.js
// Client-side JavaScript: dark mode, password strength,
// password visibility, form validation, and UI interactions
// ============================================================

// ============================================================
// Dark Mode Toggle
// ============================================================
(function initDarkMode() {
  const html = document.documentElement;
  const toggleBtn = document.getElementById('darkModeToggle');
  const icon = document.getElementById('darkModeIcon');

  // Load saved preference
  const savedTheme = localStorage.getItem('theme') || 'light';
  html.setAttribute('data-theme', savedTheme);
  updateIcon(savedTheme);

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const current = html.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      updateIcon(next);
    });
  }

  function updateIcon(theme) {
    if (!icon) return;
    if (theme === 'dark') {
      icon.className = 'bi bi-sun-fill';
    } else {
      icon.className = 'bi bi-moon-fill';
    }
  }
})();

// ============================================================
// Password Visibility Toggle
// ============================================================
function togglePassword(inputId) {
  const input = document.getElementById(inputId);
  const eye = document.getElementById(`${inputId}-eye`);
  if (!input || !eye) return;

  if (input.type === 'password') {
    input.type = 'text';
    eye.className = 'bi bi-eye-slash-fill';
  } else {
    input.type = 'password';
    eye.className = 'bi bi-eye-fill';
  }
}

// ============================================================
// Password Strength Meter
// ============================================================
(function initPasswordStrength() {
  const passwordInput = document.getElementById('password');
  const strengthFill = document.getElementById('strengthFill');
  const strengthLabel = document.getElementById('strengthLabel');

  if (!passwordInput) return;

  passwordInput.addEventListener('input', function () {
    const val = this.value;
    const score = calculateStrength(val);
    updateStrengthUI(score);
    updateRequirements(val);
  });

  function calculateStrength(password) {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  }

  function updateStrengthUI(score) {
    if (!strengthFill || !strengthLabel) return;

    const levels = [
      { label: '', color: 'transparent', width: '0%' },
      { label: 'Very Weak', color: '#fc5c65', width: '15%' },
      { label: 'Weak', color: '#fd9644', width: '30%' },
      { label: 'Fair', color: '#ffd32a', width: '50%' },
      { label: 'Good', color: '#05c46b', width: '70%' },
      { label: 'Strong', color: '#0fbcf9', width: '85%' },
      { label: 'Very Strong', color: '#0be881', width: '100%' },
    ];

    const level = levels[Math.min(score, 6)];
    strengthFill.style.width = level.width;
    strengthFill.style.background = level.color;
    strengthLabel.textContent = level.label;
    strengthLabel.style.color = level.color;
  }
})();

// ============================================================
// Password Requirements Checker
// ============================================================
function updateRequirements(password) {
  const checks = {
    'req-length': password.length >= 8,
    'req-upper': /[A-Z]/.test(password),
    'req-lower': /[a-z]/.test(password),
    'req-number': /[0-9]/.test(password),
    'req-special': /[^A-Za-z0-9]/.test(password),
  };

  const labels = {
    'req-length': 'Min 8 characters',
    'req-upper': 'One uppercase',
    'req-lower': 'One lowercase',
    'req-number': 'One number',
    'req-special': 'One special char',
  };

  for (const [id, valid] of Object.entries(checks)) {
    const el = document.getElementById(id);
    if (!el) continue;

    el.className = `req-item ${valid ? 'valid' : 'invalid'}`;
    el.innerHTML = valid
      ? `<i class="bi bi-check-circle-fill"></i> ${labels[id]}`
      : `<i class="bi bi-x-circle-fill"></i> ${labels[id]}`;
  }
}

// Also update when typing on reset-password page
(function() {
  const passEl = document.getElementById('password');
  if (passEl && document.getElementById('req-length')) {
    passEl.addEventListener('input', () => updateRequirements(passEl.value));
  }
})();

// ============================================================
// Confirm Password Match
// ============================================================
(function initConfirmPassword() {
  const confirmInput = document.getElementById('confirmPassword');
  const passwordInput = document.getElementById('password');
  const feedback = document.getElementById('confirmPasswordFeedback');

  if (!confirmInput || !passwordInput) return;

  function validate() {
    if (!confirmInput.value) return;
    if (confirmInput.value !== passwordInput.value) {
      confirmInput.classList.add('is-invalid');
      if (feedback) feedback.textContent = 'Passwords do not match.';
    } else {
      confirmInput.classList.remove('is-invalid');
      confirmInput.classList.add('is-valid');
    }
  }

  confirmInput.addEventListener('input', validate);
  passwordInput.addEventListener('input', validate);
})();

// ============================================================
// Registration Form Validation (Bootstrap 5)
// ============================================================
(function initFormValidation() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    // Prevent double submit
    const btn = document.getElementById('registerBtn');
    if (btn) {
      const text = btn.querySelector('.btn-text');
      const spinner = btn.querySelector('.btn-spinner');
      if (text) text.classList.add('d-none');
      if (spinner) spinner.classList.remove('d-none');
      btn.disabled = true;
    }

    if (!form.checkValidity()) {
      e.preventDefault();
      e.stopPropagation();
      if (btn) {
        const text = btn.querySelector('.btn-text');
        const spinner = btn.querySelector('.btn-spinner');
        if (text) text.classList.remove('d-none');
        if (spinner) spinner.classList.add('d-none');
        btn.disabled = false;
      }
    }
    form.classList.add('was-validated');
  });
})();

// ============================================================
// Login Form Validation
// ============================================================
(function initLoginValidation() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    const btn = document.getElementById('loginBtn');
    if (btn) {
      const text = btn.querySelector('.btn-text');
      const spinner = btn.querySelector('.btn-spinner');
      if (text) text.classList.add('d-none');
      if (spinner) spinner.classList.remove('d-none');
      btn.disabled = true;
    }

    if (!form.checkValidity()) {
      e.preventDefault();
      e.stopPropagation();
      if (btn) {
        const text = btn.querySelector('.btn-text');
        const spinner = btn.querySelector('.btn-spinner');
        if (text) text.classList.remove('d-none');
        if (spinner) spinner.classList.add('d-none');
        btn.disabled = false;
      }
    }
    form.classList.add('was-validated');
  });
})();

// ============================================================
// Auto-dismiss flash alerts after 5 seconds
// ============================================================
(function autoDismissAlerts() {
  const alerts = document.querySelectorAll('.flash-alert');
  alerts.forEach((alert) => {
    setTimeout(() => {
      const bsAlert = bootstrap.Alert.getOrCreateInstance(alert);
      if (bsAlert) bsAlert.close();
    }, 5000);
  });
})();

// ============================================================
// Navbar scroll effect
// ============================================================
(function navbarScroll() {
  const navbar = document.getElementById('mainNavbar');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
      navbar.style.boxShadow = '0 4px 20px rgba(0,0,0,0.1)';
    } else {
      navbar.style.boxShadow = 'none';
    }
  }, { passive: true });
})();
