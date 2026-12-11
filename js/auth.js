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

const registerForm = document.getElementById('registerForm');
const loginForm = document.getElementById('loginForm');
const authHeading = document.getElementById('authHeading');
const authTag = document.getElementById('authTag');

function switchAuthMode(mode) {
  if (!registerForm || !loginForm) return;
  if (mode === 'register') {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    if (authHeading) authHeading.textContent = 'Create Account';
    if (authTag) authTag.textContent = 'Organize academics, skills & internships in one place';
  } else {
    registerForm.style.display = 'none';
    loginForm.style.display = 'block';
    if (authHeading) authHeading.textContent = 'Sign In';
    if (authTag) authTag.textContent = 'Access your StudentSphere workspace';
  }
}

const showRegisterLink = document.getElementById('showRegisterLink');
if (showRegisterLink) {
  showRegisterLink.addEventListener('click', (e) => {
    e.preventDefault();
    switchAuthMode('register');
  });
}

const showLoginLink = document.getElementById('showLoginLink');
if (showLoginLink) {
  showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    switchAuthMode('login');
  });
}

// Registration Handler -> POST /api/auth/register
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

      // If backend returns the created user, log in immediately; otherwise switch to Sign In form
      const createdUser = data.user || (data.user_id || data.id ? {
        user_id: data.user_id || data.id,
        name,
        email,
        department
      } : null);

      if (createdUser && createdUser.user_id) {
        localStorage.setItem('currentUser', JSON.stringify(createdUser));
        window.location.href = 'dashboard.html';
      } else {
        showMessage('msg', 'Account created! Please sign in below.', 'success');
        document.getElementById('loginEmail').value = email;
        switchAuthMode('login');
      }
    } catch (err) {
      showMessage('msg', 'Cannot connect to backend server.', 'error');
    }
  });
}

// Login Handler -> POST /api/auth/login
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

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
      showMessage('msg', 'Cannot connect to backend server.', 'error');
    }
  });
}