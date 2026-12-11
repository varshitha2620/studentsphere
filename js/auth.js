// js/auth.js

function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = 'Hide';
  } else {
    input.type = 'password';
    btn.textContent = 'Show';
  }
}

// Registration Handler -> POST /api/auth/register
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const department = document.getElementById('department').value;

    if (!name || !email || !password || !confirmPassword || !department) {
      return showMessage('msg', 'Please fill in all required fields.', 'error');
    }
    if (password !== confirmPassword) {
      return showMessage('msg', 'Passwords do not match.', 'error');
    }
    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{12,}$/;
    if (!strongRegex.test(password)) {
      return showMessage('msg', 'Password must be 12+ chars with uppercase, lowercase, number, and symbol.', 'error');
    }

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, department })
      });
      const data = await res.json();
      if (!res.ok) {
        return showMessage('msg', data.error || 'Registration failed.', 'error');
      }
      showMessage('msg', 'Account created in MySQL! Redirecting to login...', 'success');
      setTimeout(() => { window.location.href = 'index.html'; }, 1200);
    } catch (err) {
      showMessage('msg', 'Cannot connect to backend server on port 5000.', 'error');
    }
  });
}

// Login Handler -> POST /api/auth/login
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
      return showMessage('msg', 'Please enter your email and password.', 'error');
    }

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        return showMessage('msg', data.error || 'Invalid email or password.', 'error');
      }
      localStorage.setItem('currentUser', JSON.stringify(data.user));
      window.location.href = 'dashboard.html';
    } catch (err) {
      showMessage('msg', 'Cannot connect to backend server on port 5000.', 'error');
    }
  });
}
