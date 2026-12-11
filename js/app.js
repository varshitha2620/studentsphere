// js/app.js
const API_BASE = 'https://studentsphere-api-0wni.onrender.com/api';
function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  const currentPath = window.location.pathname.split('/').pop() || 'dashboard.html';

  sidebar.innerHTML = `
    <div class="brand">
      <div class="brand-icon">S</div>
      <span>StudentSphere</span>
    </div>
    <nav class="nav-menu">
      <a href="dashboard.html" class="nav-link ${currentPath === 'dashboard.html' ? 'active' : ''}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
        Dashboard
      </a>
      <a href="academics.html" class="nav-link ${currentPath === 'academics.html' ? 'active' : ''}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
        Academics
      </a>
      <a href="career.html" class="nav-link ${currentPath === 'career.html' ? 'active' : ''}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
        Career &amp; Skills
      </a>
      <a href="profile.html" class="nav-link ${currentPath === 'profile.html' ? 'active' : ''}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        Profile
      </a>
    </nav>

    <div class="sidebar-promo">
      <h4>Stay Placement Ready</h4>
      <p>Keep your skills &amp; internship tracker updated weekly.</p>
      <a href="career.html" class="btn-dark">Update Progress</a>
    </div>

    <div class="sidebar-footer">
      <a href="index.html" onclick="logout()" class="nav-link" style="color:#db2777;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        Logout
      </a>
    </div>
  `;
}

function showMessage(elId, message, type = 'error') {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = message;
  el.className = `msg show ${type}`;
  setTimeout(() => { el.className = 'msg'; }, 4000);
}

function getCurrentUser() {
  const raw = localStorage.getItem('currentUser');
  if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.user_id) return parsed;
  }
  // Default to seeded MySQL user_id = 1 if opened directly
  const fallback = {
    user_id: 1,
    name: 'Varshitha C S',
    email: 'varshitha@student.edu',
    department: 'Information Science & Engineering',
    college: 'DSATM',
    semester: 3
  };
  localStorage.setItem('currentUser', JSON.stringify(fallback));
  return fallback;
}

function logout() {
  localStorage.removeItem('currentUser');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

document.addEventListener('DOMContentLoaded', () => {
  renderSidebar();
});
// ==========================================
// FLOATING AI ASSISTANT WIDGET (All Pages)
// ==========================================
function initAIAssistant() {
  if (!document.querySelector('.app-shell')) return;

  // Inject widget styles matching StudentSphere theme
  const style = document.createElement('style');
  style.textContent = `
    .ai-fab {
      position: fixed; bottom: 26px; right: 26px; z-index: 999;
      padding: 13px 20px; border-radius: 999px;
      background: var(--ink-deep, #111318); color: var(--paper, #ffffff);
      border: 1px solid rgba(195, 164, 123, 0.4);
      font-weight: 700; font-size: 0.88rem; cursor: pointer;
      box-shadow: 0 12px 30px rgba(0,0,0,0.28);
      display: flex; align-items: center; gap: 8px;
      transition: transform 0.2s ease;
    }
    .ai-fab:hover { transform: translateY(-2px); }
    .ai-drawer {
      position: fixed; bottom: 84px; right: 26px; z-index: 999;
      width: 370px; max-width: calc(100vw - 40px); height: 490px;
      background: var(--paper-card, #ffffff); color: var(--ink, #111827);
      border: 1px solid var(--border-warm, #e2e8f0);
      border-radius: 22px; box-shadow: 0 24px 60px rgba(0,0,0,0.28);
      display: none; flex-direction: column; overflow: hidden;
    }
    .ai-drawer.open { display: flex; }
    .ai-drawer-head {
      padding: 16px 18px; background: var(--ink-deep, #111318); color: var(--paper, #ffffff);
      display: flex; justify-content: space-between; align-items: center;
    }
    .ai-drawer-head strong { font-size: 0.95rem; }
    .ai-drawer-messages {
      flex: 1; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;
      font-size: 0.86rem; line-height: 1.5;
    }
    .ai-msg { padding: 10px 14px; border-radius: 14px; max-width: 85%; white-space: pre-wrap; }
    .ai-msg.bot { background: var(--paper, #f3f4f6); align-self: flex-start; }
    .ai-msg.user { background: var(--ink-deep, #4f46e5); color: #ffffff; align-self: flex-end; }
    .ai-drawer-form {
      display: flex; gap: 8px; padding: 12px; border-top: 1px solid var(--border-warm, #e2e8f0);
      background: var(--paper-light, #fafafa);
    }
    .ai-drawer-form input { flex: 1; padding: 9px 13px; border-radius: 999px; font-size: 0.85rem; }
    .ai-drawer-form button { padding: 9px 16px; border-radius: 999px; }
  `;
  document.head.appendChild(style);

  // Create Floating Button & Chat Drawer
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <button class="ai-fab" id="aiToggleBtn" type="button">
      <span>✦ Ask AI Mentor</span>
    </button>
    <div class="ai-drawer" id="aiDrawer">
      <div class="ai-drawer-head">
        <div>
          <strong>StudentSphere AI Mentor</strong>
          <div style="font-size:0.72rem; opacity:0.8;">Subjects • Skills • Career Guidance</div>
        </div>
        <button type="button" id="aiCloseBtn" style="background:none; border:none; color:inherit; font-size:20px; cursor:pointer;">×</button>
      </div>
      <div class="ai-drawer-messages" id="aiMessages">
        <div class="ai-msg bot">Hi! I have access to your enrolled subjects, pending assignments, skills, and internship tracker. What would you like help with today?</div>
      </div>
      <form class="ai-drawer-form" id="aiChatForm">
        <input type="text" id="aiInput" placeholder="Ask about a subject, skill, or role..." required />
        <button type="submit" class="btn">Send</button>
      </form>
    </div>
  `;
  document.body.appendChild(wrapper);

  const drawer = document.getElementById('aiDrawer');
  const messagesBox = document.getElementById('aiMessages');
  const input = document.getElementById('aiInput');

  const toggleDrawer = () => drawer.classList.toggle('open');
  document.getElementById('aiToggleBtn').addEventListener('click', toggleDrawer);
  document.getElementById('aiCloseBtn').addEventListener('click', toggleDrawer);

  // Also connect the top header pill button on dashboard.html if clicked
  const headerAiBtn = document.querySelector('.ai-pill-btn');
  if (headerAiBtn) {
    headerAiBtn.addEventListener('click', (e) => {
      e.preventDefault();
      drawer.classList.add('open');
      input.focus();
    });
  }

  document.getElementById('aiChatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    messagesBox.innerHTML += `<div class="ai-msg user">${escapeHtml(text)}</div>`;
    input.value = '';
    const typingId = 'typing-' + Date.now();
    messagesBox.innerHTML += `<div class="ai-msg bot" id="${typingId}">Thinking...</div>`;
    messagesBox.scrollTop = messagesBox.scrollHeight;

    try {
      const user = getCurrentUser();
      const res = await fetch(`${API_BASE}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.user_id || 1, message: text })
      });
      const data = await res.json();
      document.getElementById(typingId).textContent = data.reply || data.error || 'No response received.';
    } catch (err) {
      document.getElementById(typingId).textContent = 'Error connecting to AI server.';
    }
    messagesBox.scrollTop = messagesBox.scrollHeight;
  });
}

document.addEventListener('DOMContentLoaded', initAIAssistant);
// ==========================================
// AI AUTOMATION & CAREER HELPERS
// ==========================================

// 1. One-Click "Auto-Plan My Week"
async function autoPlanMyWeek(btnElement) {
  const originalText = btnElement ? btnElement.textContent : '';
  if (btnElement) {
    btnElement.disabled = true;
    btnElement.textContent = '✨ Planning...';
  }
  try {
    const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
    const res = await fetch(`${API_BASE}/ai/auto-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.user_id || 1 })
    });
    const data = await res.json();
    alert(data.message || 'Weekly study plan generated!');
    window.location.reload();
  } catch (err) {
    alert('Could not auto-plan right now. Check that backend server is running.');
  } finally {
    if (btnElement) {
      btnElement.disabled = false;
      btnElement.textContent = originalText;
    }
  }
}

// 2. Generate & Display Tailored Cover Letter Modal
async function generateCoverLetter(companyName, role) {
  const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
  const modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(28,25,23,0.6);display:flex;align-items:center;justify-content:center;z-index:9999;padding:1rem;';
  modal.innerHTML = `
    <div style="background:#FAF6F0;color:#1C1917;max-width:540px;width:100%;border-radius:18px;padding:1.5rem;box-shadow:0 20px 40px rgba(0,0,0,0.2);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
        <h3 style="margin:0;font-size:1.1rem;">✨ AI Cover Letter — ${role} @ ${companyName}</h3>
        <button id="closeClModal" style="border:none;background:transparent;font-size:1.2rem;cursor:pointer;">✕</button>
      </div>
      <textarea id="clOutput" rows="10" style="width:100%;padding:0.75rem;border-radius:10px;border:1px solid #D6CEC2;background:#FFFDF9;font-family:inherit;font-size:0.9rem;line-height:1.5;">Drafting tailored cover letter from your skills & coursework...</textarea>
      <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:0.75rem;">
        <button id="copyClBtn" style="background:#1C1917;color:#FAF6F0;border:none;padding:0.55rem 1rem;border-radius:999px;cursor:pointer;font-size:0.85rem;">Copy Letter</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#closeClModal').onclick = () => modal.remove();
  modal.querySelector('#copyClBtn').onclick = () => {
    navigator.clipboard.writeText(modal.querySelector('#clOutput').value);
    modal.querySelector('#copyClBtn').textContent = '✓ Copied!';
  };

  try {
    const res = await fetch(`${API_BASE}/ai/cover-letter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.user_id || 1, company_name: companyName, role })
    });
    const data = await res.json();
    modal.querySelector('#clOutput').value = data.coverLetter || 'Could not generate cover letter.';
  } catch (err) {
    modal.querySelector('#clOutput').value = 'Error connecting to AI server.';
  }
}

// 3. Check Skill Gap vs. Internship Readiness Score
async function checkInternshipReadiness(companyName, role, targetElement) {
  if (targetElement) targetElement.textContent = 'Calculating match...';
  try {
    const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
    const res = await fetch(`${API_BASE}/ai/readiness`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.user_id || 1, company_name: companyName, role })
    });
    const data = await res.json();
    const summary = `🎯 ${data.score}% Match — ${data.advice}`;
    if (targetElement) {
      targetElement.textContent = summary;
    } else {
      alert(summary);
    }
  } catch (err) {
    if (targetElement) targetElement.textContent = 'Readiness check unavailable.';
  }
}