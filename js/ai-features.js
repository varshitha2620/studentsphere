const AI_API_BASE = 'https://studentsphere-api-0wni.onrender.com/api';

// 1. One-Click "Auto-Plan My Week"
async function autoPlanMyWeek(btnElement) {
  const originalText = btnElement ? btnElement.textContent : '';
  if (btnElement) {
    btnElement.disabled = true;
    btnElement.textContent = '✨ Planning...';
  }
  try {
    const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
    const res = await fetch(`${AI_API_BASE}/ai/auto-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.user_id || 1 })
    });
    const data = await res.json();
    alert(data.message || 'Weekly study plan generated!');
    window.location.reload();
  } catch (err) {
    alert('Could not auto-plan right now. Make sure node server.js is running.');
  } finally {
    if (btnElement) {
      btnElement.disabled = false;
      btnElement.textContent = originalText;
    }
  }
}

// 2. Tailored Cover Letter Modal
async function generateCoverLetter(companyName, role) {
  const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
  const modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(28,25,23,0.6);display:flex;align-items:center;justify-content:center;z-index:9999;padding:1rem;';
  modal.innerHTML = `
    <div style="background:#FAF6F0;color:#1C1917;max-width:540px;width:100%;border-radius:18px;padding:1.5rem;box-shadow:0 20px 40px rgba(0,0,0,0.2);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
        <h3 style="margin:0;font-size:1.05rem;">✨ AI Cover Letter — ${role} @ ${companyName}</h3>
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
    const res = await fetch(`${AI_API_BASE}/ai/cover-letter`, {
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

// 3. Skill Gap vs. Internship Readiness Score
async function checkInternshipReadiness(companyName, role, targetElement) {
  if (targetElement) targetElement.textContent = 'Calculating match...';
  try {
    const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
    const res = await fetch(`${AI_API_BASE}/ai/readiness`, {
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

// 4. Auto-attach "✨ Auto-Plan My Week" next to "+ Add" on Upcoming Schedule
window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('h2, h3, h4').forEach(heading => {
    if (heading.textContent.includes('Upcoming Schedule')) {
      const headerRow = heading.parentElement;
      if (headerRow && !headerRow.querySelector('.auto-plan-btn')) {
        const btn = document.createElement('button');
        btn.className = 'btn-pill auto-plan-btn';
        btn.style.cssText = 'margin-left:auto;margin-right:0.4rem;cursor:pointer;font-size:0.78rem;padding:0.3rem 0.75rem;border-radius:999px;border:1px solid #D6CEC2;background:#FAF6F0;color:#1C1917;';
        btn.textContent = '✨ Auto-Plan';
        btn.onclick = () => autoPlanMyWeek(btn);
        const addBtn = headerRow.querySelector('button, a');
        if (addBtn) {
          headerRow.insertBefore(btn, addBtn);
        } else {
          headerRow.appendChild(btn);
        }
      }
    }
  });
});
// 5. Auto-attach Cover Letter & Match Score buttons to internship cards in career.html
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    document.querySelectorAll('[data-company], .internship-card, tr').forEach(card => {
      const text = card.innerText || '';
      // Find cards that display an internship status badge
      if (/(Interview|Applied|Saved|Offer|Rejected)/i.test(text) && !card.querySelector('.ai-intern-actions')) {
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        const role = lines[0] || 'Software Intern';
        const company = (lines[1] || 'Company').split('•')[0].trim();

        const bar = document.createElement('div');
        bar.className = 'ai-intern-actions';
        bar.style.cssText = 'margin-top:0.5rem;display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;';
        bar.innerHTML = `
          <button type="button" class="btn-pill" onclick="generateCoverLetter('${company.replace(/'/g, "\\'")}', '${role.replace(/'/g, "\\'")}')">✨ Cover Letter</button>
          <button type="button" class="btn-pill" onclick="checkInternshipReadiness('${company.replace(/'/g, "\\'")}', '${role.replace(/'/g, "\\'")}', this.nextElementSibling)">🎯 Match Score</button>
          <span style="font-size:0.82rem;color:#57534E;"></span>
        `;
        card.appendChild(bar);
      }
    });
  }, 600);
});
// ==========================================
// 6. INTERACTIVE UI & VISUAL POLISH FEATURES
// (Pomodoro Timer, GitHub Stats, Urgency Badges & Bell Alerts)
// ==========================================

window.addEventListener('DOMContentLoaded', () => {
  initPomodoroTimer();
  initGitHubWidget();
  initDeadlineUrgencyAndBell();
});

// ------------------------------------------
// A. 25-Minute Pomodoro Focus Timer -> Auto-logs to Study_Schedule
// ------------------------------------------
function initPomodoroTimer() {
  if (document.getElementById('pomoTriggerBtn')) return;

  const timerBtn = document.createElement('button');
  timerBtn.id = 'pomoTriggerBtn';
  timerBtn.type = 'button';
  timerBtn.className = 'btn-pill';
  timerBtn.innerHTML = '⏱️ Focus Timer';
  timerBtn.style.cssText = 'cursor:pointer;font-size:0.78rem;padding:0.32rem 0.8rem;border-radius:999px;border:1px solid #1C1917;background:#1C1917;color:#FAF6F0;display:inline-flex;align-items:center;gap:0.25rem;';
  timerBtn.onclick = openPomodoroModal;

  // 1. Try placing it directly next to the "Auto-Plan My Week" button on Dashboard
  const autoPlanBtn = Array.from(document.querySelectorAll('button'))
    .find(b => b.textContent.includes('Auto-Plan'));

  if (autoPlanBtn && autoPlanBtn.parentElement) {
    timerBtn.style.marginTop = '0.35rem';
    autoPlanBtn.parentElement.appendChild(timerBtn);
  } else {
    // 2. Otherwise float cleanly above the Export Resume & Ask AI Mentor stack
    timerBtn.style.cssText += 'position:fixed;bottom:7.6rem;right:1.5rem;z-index:9998;box-shadow:0 6px 18px rgba(0,0,0,0.18);';
    document.body.appendChild(timerBtn);
  }
}

function openPomodoroModal() {
  if (document.getElementById('pomodoroModal')) return;

  let secondsLeft = 25 * 60;
  let intervalId = null;
  let isRunning = false;

  const modal = document.createElement('div');
  modal.id = 'pomodoroModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(28,25,23,0.6);display:flex;align-items:center;justify-content:center;z-index:9999;padding:1rem;';
  modal.innerHTML = `
    <div style="background:#FAF6F0;color:#1C1917;max-width:400px;width:100%;border-radius:20px;padding:1.75rem;text-align:center;box-shadow:0 20px 45px rgba(0,0,0,0.25);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
        <span style="font-weight:700;font-size:1rem;">⏱️ Deep Focus Pomodoro</span>
        <button id="closePomoBtn" style="border:none;background:transparent;font-size:1.2rem;cursor:pointer;">✕</button>
      </div>
      <input id="pomoTaskInput" type="text" placeholder="What are you focusing on? (e.g., DSA Trees)" 
        style="width:100%;padding:0.6rem 0.85rem;margin:0.75rem 0;border-radius:10px;border:1px solid #D6CEC2;background:#FFFDF9;font-family:inherit;font-size:0.88rem;" />
      <div id="pomoClock" style="font-size:3.2rem;font-weight:800;letter-spacing:2px;margin:0.75rem 0;font-variant-numeric:tabular-nums;">25:00</div>
      <div style="display:flex;justify-content:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.75rem;">
        <button id="pomoStartBtn" style="background:#1C1917;color:#FAF6F0;border:none;padding:0.55rem 1.25rem;border-radius:999px;cursor:pointer;font-weight:600;">▶ Start</button>
        <button id="pomoResetBtn" style="background:#EDE6DA;color:#1C1917;border:1px solid #D6CEC2;padding:0.55rem 1rem;border-radius:999px;cursor:pointer;">Reset</button>
        <button id="pomoDemoFinishBtn" title="Simulate timer completion for demo" style="background:#FAF6F0;color:#57534E;border:1px dashed #A8A29E;padding:0.55rem 0.9rem;border-radius:999px;cursor:pointer;font-size:0.8rem;">⚡ Complete & Log</button>
      </div>
      <p id="pomoStatus" style="font-size:0.8rem;color:#57534E;margin:0;">Completing a session auto-logs it to your Study Schedule.</p>
    </div>
  `;
  document.body.appendChild(modal);

  const clockEl = modal.querySelector('#pomoClock');
  const startBtn = modal.querySelector('#pomoStartBtn');
  const statusEl = modal.querySelector('#pomoStatus');

  const updateDisplay = () => {
    const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const s = String(secondsLeft % 60).padStart(2, '0');
    clockEl.textContent = `${m}:${s}`;
  };

  const logCompletedSession = async () => {
    clearInterval(intervalId);
    isRunning = false;
    const taskName = modal.querySelector('#pomoTaskInput').value.trim() || 'Pomodoro Deep Focus Session';
    statusEl.textContent = 'Saving completed session to MySQL...';

    try {
      const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
      const now = new Date();
      const endStr = now.toTimeString().slice(0, 8);
      const startObj = new Date(now.getTime() - 25 * 60000);
      const startStr = startObj.toTimeString().slice(0, 8);
      const dateStr = now.toISOString().split('T')[0];

      await fetch(`${AI_API_BASE}/schedules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.user_id || 1,
          activity_name: `🍅 ${taskName} (25m)`,
          study_date: dateStr,
          start_time: startStr,
          end_time: endStr
        })
      });
      statusEl.innerHTML = '✅ <b>Logged to Study Schedule!</b> Reloading...';
      setTimeout(() => window.location.reload(), 900);
    } catch (err) {
      statusEl.textContent = '⚠️ Could not save session—check backend server.';
    }
  };

  startBtn.onclick = () => {
    if (isRunning) {
      clearInterval(intervalId);
      isRunning = false;
      startBtn.textContent = '▶ Resume';
    } else {
      isRunning = true;
      startBtn.textContent = '⏸ Pause';
      intervalId = setInterval(() => {
        secondsLeft--;
        updateDisplay();
        if (secondsLeft <= 0) logCompletedSession();
      }, 1000);
    }
  };

  modal.querySelector('#pomoResetBtn').onclick = () => {
    clearInterval(intervalId);
    isRunning = false;
    secondsLeft = 25 * 60;
    startBtn.textContent = '▶ Start';
    updateDisplay();
  };

  modal.querySelector('#pomoDemoFinishBtn').onclick = logCompletedSession;
  modal.querySelector('#closePomoBtn').onclick = () => {
    clearInterval(intervalId);
    modal.remove();
  };
}

// ------------------------------------------
// B. GitHub Live Stats Widget (Career & Skills page)
// ------------------------------------------
function initGitHubWidget() {
  const isCareerPage = window.location.pathname.toLowerCase().includes('career') ||
    document.body.innerText.includes('Internship');
  if (!isCareerPage || document.getElementById('githubStatsCard')) return;

  const mainContainer = document.querySelector('main, .main-content, .dashboard-grid, .content') || document.body;
  const savedUser = localStorage.getItem('studentsphere_github') || '';

  const card = document.createElement('div');
  card.id = 'githubStatsCard';
  card.style.cssText = 'background:#FFFDF9;border:1px solid #E7E0D4;border-radius:18px;padding:1.25rem 1.5rem;margin:1.25rem 0;box-shadow:0 4px 16px rgba(28,25,23,0.04);';
  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
      <div>
        <h3 style="margin:0;font-size:1.05rem;">🐙 GitHub Live Developer Stats</h3>
        <p style="margin:0.2rem 0 0;font-size:0.82rem;color:#57534E;">Showcase live repositories, followers & top languages to recruiters</p>
      </div>
      <div style="display:flex;gap:0.4rem;">
        <input id="ghUserInput" type="text" value="${savedUser}" placeholder="Enter GitHub username..." 
          style="padding:0.45rem 0.85rem;border-radius:999px;border:1px solid #D6CEC2;background:#FAF6F0;font-size:0.85rem;" />
        <button id="ghFetchBtn" type="button" style="background:#1C1917;color:#FAF6F0;border:none;padding:0.45rem 1rem;border-radius:999px;cursor:pointer;font-size:0.85rem;">Fetch Stats</button>
      </div>
    </div>
    <div id="ghStatsResult" style="margin-top:0.9rem;font-size:0.88rem;color:#44403C;"></div>
  `;

  mainContainer.appendChild(card);

  const fetchGitHub = async (username) => {
    if (!username) return;
    localStorage.setItem('studentsphere_github', username);
    const out = card.querySelector('#ghStatsResult');
    out.textContent = 'Fetching live GitHub profile...';

    try {
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}`),
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10`)
      ]);
      if (!userRes.ok) throw new Error('GitHub user not found');

      const profile = await userRes.json();
      const repos = await reposRes.json();
      const langs = [...new Set(repos.map(r => r.language).filter(Boolean))].slice(0, 4);
      const latestRepo = repos[0] ? `${repos[0].name} (updated ${new Date(repos[0].updated_at).toLocaleDateString()})` : 'N/A';

      out.innerHTML = `
        <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;background:#FAF6F0;padding:0.85rem 1rem;border-radius:12px;">
          <img src="${profile.avatar_url}" alt="${profile.login}" style="width:46px;height:46px;border-radius:50%;border:1px solid #D6CEC2;" />
          <div style="flex:1;min-width:180px;">
            <div style="font-weight:700;">${profile.name || profile.login} <span style="font-weight:400;color:#78716C;">(@${profile.login})</span></div>
            <div style="font-size:0.8rem;color:#57534E;">Top Languages: <b>${langs.join(', ') || 'Not detected'}</b> • Latest Push: ${latestRepo}</div>
          </div>
          <div style="display:flex;gap:1rem;text-align:center;">
            <div><div style="font-weight:800;font-size:1.1rem;">${profile.public_repos}</div><div style="font-size:0.72rem;color:#78716C;">Repos</div></div>
            <div><div style="font-weight:800;font-size:1.1rem;">${profile.followers}</div><div style="font-size:0.72rem;color:#78716C;">Followers</div></div>
          </div>
        </div>
      `;
    } catch (err) {
      out.innerHTML = `<span style="color:#B91C1C;">⚠️ ${err.message}. Check the username and try again.</span>`;
    }
  };

  card.querySelector('#ghFetchBtn').onclick = () => {
    fetchGitHub(card.querySelector('#ghUserInput').value.trim());
  };

  if (savedUser) fetchGitHub(savedUser);
}

// ------------------------------------------
// C. Deadline Urgency Badges & Notification Bell Dropdown
// ------------------------------------------
async function initDeadlineUrgencyAndBell() {
  if (!document.getElementById('urgencyPulseStyle')) {
    const style = document.createElement('style');
    style.id = 'urgencyPulseStyle';
    style.textContent = `
      @keyframes pulseAmber { 0%,100% { opacity: 1; } 50% { opacity: 0.55; } }
      .badge-overdue { background:#FEE2E2;color:#B91C1C;border:1px solid #FCA5A5;padding:0.15rem 0.55rem;border-radius:999px;font-size:0.72rem;font-weight:700;margin-left:0.4rem; }
      .badge-urgent { background:#FEF3C7;color:#B45309;border:1px solid #FCD34D;padding:0.15rem 0.55rem;border-radius:999px;font-size:0.72rem;font-weight:700;margin-left:0.4rem;animation:pulseAmber 1.6s infinite; }
    `;
    document.head.appendChild(style);
  }

  try {
    const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
    const res = await fetch(`${AI_API_BASE}/assignments/${user.user_id || 1}`);
    const assignments = await res.json();
    if (!Array.isArray(assignments)) return;

    const now = new Date();
    const pending = assignments.filter(a => a.status === 'Pending');
    const alerts = [];

    pending.forEach(a => {
      const due = new Date(a.due_date);
      const hoursLeft = (due - now) / (1000 * 60 * 60);
      if (hoursLeft < 0) {
        alerts.push(`🔴 <b>${a.title}</b> — Overdue (${due.toLocaleDateString()})`);
      } else if (hoursLeft <= 48) {
        alerts.push(`🟠 <b>${a.title}</b> — Due in ${Math.max(1, Math.round(hoursLeft))}h`);
      } else {
        alerts.push(`🟢 <b>${a.title}</b> — Due ${due.toLocaleDateString()}`);
      }
    });

    // Apply urgency badges now AND whenever async table/cards finish rendering
    const applyBadges = () => {
      pending.forEach(a => {
        const hoursLeft = (new Date(a.due_date) - now) / (1000 * 60 * 60);
        const badgeHTML = hoursLeft < 0
          ? `<span class="badge-overdue">Overdue</span>`
          : (hoursLeft <= 48 ? `<span class="badge-urgent">Due in &lt;48h</span>` : '');
        if (!badgeHTML) return;

        document.querySelectorAll('td, li, h4, strong, span, div').forEach(el => {
          if (el.children.length === 0 && el.textContent.trim() === a.title && !el.dataset.badged) {
            el.dataset.badged = 'true';
            el.insertAdjacentHTML('afterend', badgeHTML);
          }
        });
      });
    };

    applyBadges();
    const observer = new MutationObserver(applyBadges);
    observer.observe(document.body, { childList: true, subtree: true });

    // Detect top-right notification bell (supports SVG icons, emoji, or header icon buttons)
    const bellBtn = Array.from(document.querySelectorAll('button, [role="button"], .bell, .notification-btn, header div, nav div'))
      .find(el => {
        const rect = el.getBoundingClientRect();
        const isTopRight = rect.width > 0 && rect.top < 120 && rect.right > window.innerWidth - 180;
        const hasBellMarkup = el.innerHTML.includes('🔔') || el.querySelector('svg') || /bell|notif/i.test(el.className.toString() + (el.id || ''));
        return isTopRight && hasBellMarkup && rect.width < 90;
      });

    if (bellBtn) {
      // Update any numeric badge inside the bell button
      bellBtn.querySelectorAll('span, div').forEach(badge => {
        if (/^\d+$/.test(badge.textContent.trim())) {
          badge.textContent = pending.length;
        }
      });

      bellBtn.style.cursor = 'pointer';
      bellBtn.onclick = (e) => {
        e.stopPropagation();
        let dropdown = document.getElementById('deadlineBellDropdown');
        if (dropdown) {
          dropdown.remove();
          return;
        }
        dropdown = document.createElement('div');
        dropdown.id = 'deadlineBellDropdown';
        dropdown.style.cssText = 'position:fixed;top:4.2rem;right:1.5rem;width:310px;background:#FFFDF9;border:1px solid #D6CEC2;border-radius:16px;padding:1rem;box-shadow:0 16px 36px rgba(28,25,23,0.18);z-index:9999;font-size:0.84rem;color:#1C1917;';
        dropdown.innerHTML = `
          <div style="font-weight:700;margin-bottom:0.5rem;display:flex;justify-content:space-between;">
            <span>🔔 Deadline Alerts (${pending.length})</span>
            <span style="cursor:pointer;color:#78716C;" onclick="this.closest('#deadlineBellDropdown').remove()">✕</span>
          </div>
          ${alerts.length
            ? alerts.map(item => `<div style="padding:0.45rem 0;border-top:1px solid #F0EAE1;">${item}</div>`).join('')
            : '<div style="color:#57534E;padding:0.4rem 0;">All caught up! No pending deadlines.</div>'}
        `;
        document.body.appendChild(dropdown);
      };
    }
  } catch (err) {
    console.warn('Deadline badge check skipped:', err.message);
  }
}
// ==========================================
// 7. ACADEMIC & PORTFOLIO SUITE
// (SGPA/CGPA Calculator, Skill Radar Chart, One-Click Resume Export)
// ==========================================

window.addEventListener('DOMContentLoaded', () => {
  initSGPACalculator();
  initSkillRadarChart();
  initResumeExport();
});

// ------------------------------------------
// A. SGPA / CGPA Calculator (Injects on Academics & Dashboard)
// ------------------------------------------
async function initSGPACalculator() {
  const path = window.location.pathname.toLowerCase();
  const isAcademics = path.includes('academic') || document.body.innerText.includes('Subjects');
  if (!isAcademics || document.getElementById('sgpaCalculatorCard')) return;

  const mainContainer = document.querySelector('main, .main-content, .dashboard-grid, .content') || document.body;
  const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');

  let subjects = [];
  try {
    const res = await fetch(`${AI_API_BASE}/subjects/${user.user_id || 1}`);
    const data = await res.json();
    if (Array.isArray(data)) subjects = data;
  } catch (err) {
    console.warn('SGPA subject fetch skipped:', err.message);
  }

  const defaultRows = subjects.length
    ? subjects.map(s => ({ name: s.subject_name, credits: 4, grade: 9 }))
    : [
        { name: 'Data Structures & Algorithms', credits: 4, grade: 9 },
        { name: 'Operating Systems', credits: 4, grade: 8 },
        { name: 'Web Programming (PBL)', credits: 3, grade: 10 }
      ];

  const card = document.createElement('div');
  card.id = 'sgpaCalculatorCard';
  card.style.cssText = 'background:#FFFDF9;border:1px solid #E7E0D4;border-radius:18px;padding:1.35rem 1.5rem;margin:1.25rem 0;box-shadow:0 4px 16px rgba(28,25,23,0.04);';
  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.85rem;">
      <div>
        <h3 style="margin:0;font-size:1.05rem;">🎓 SGPA & CGPA Calculator</h3>
        <p style="margin:0.2rem 0 0;font-size:0.82rem;color:#57534E;">10-Point VTU / Engineering Grade Scale • Auto-loaded from your enrolled subjects</p>
      </div>
      <div style="display:flex;align-items:center;gap:0.75rem;background:#1C1917;color:#FAF6F0;padding:0.45rem 1rem;border-radius:999px;">
        <span style="font-size:0.8rem;opacity:0.85;">Estimated SGPA:</span>
        <strong id="sgpaResultValue" style="font-size:1.15rem;">9.00</strong>
      </div>
    </div>

    <div id="sgpaRowsContainer" style="display:flex;flex-direction:column;gap:0.5rem;"></div>

    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-top:0.9rem;padding-top:0.85rem;border-top:1px solid #F0EAE1;">
      <button id="addSgpaRowBtn" type="button" style="background:#EDE6DA;color:#1C1917;border:1px solid #D6CEC2;padding:0.4rem 0.9rem;border-radius:999px;cursor:pointer;font-size:0.82rem;font-weight:600;">+ Add Course</button>
      <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;font-size:0.84rem;">
        <label style="color:#57534E;">Prev CGPA:</label>
        <input id="prevCgpaInput" type="number" step="0.01" min="0" max="10" placeholder="e.g. 8.65" style="width:82px;padding:0.35rem 0.55rem;border-radius:8px;border:1px solid #D6CEC2;background:#FAF6F0;" />
        <label style="color:#57534E;">Completed Sems:</label>
        <input id="prevSemsInput" type="number" min="0" max="8" value="2" style="width:56px;padding:0.35rem 0.55rem;border-radius:8px;border:1px solid #D6CEC2;background:#FAF6F0;" />
        <span style="background:#FAF6F0;border:1px solid #D6CEC2;padding:0.35rem 0.8rem;border-radius:999px;">Cumulative CGPA: <strong id="cgpaResultValue">—</strong></span>
      </div>
    </div>
  `;
  mainContainer.appendChild(card);

  const rowsContainer = card.querySelector('#sgpaRowsContainer');
  const sgpaOut = card.querySelector('#sgpaResultValue');
  const cgpaOut = card.querySelector('#cgpaResultValue');
  const prevCgpaInput = card.querySelector('#prevCgpaInput');
  const prevSemsInput = card.querySelector('#prevSemsInput');

  const recalculate = () => {
    let totalCredits = 0;
    let weightedPoints = 0;
    rowsContainer.querySelectorAll('.sgpa-row').forEach(row => {
      const credits = parseFloat(row.querySelector('.sgpa-cred').value) || 0;
      const grade = parseFloat(row.querySelector('.sgpa-grade').value) || 0;
      totalCredits += credits;
      weightedPoints += credits * grade;
    });

    const sgpa = totalCredits > 0 ? weightedPoints / totalCredits : 0;
    sgpaOut.textContent = sgpa.toFixed(2);

    const prevCgpa = parseFloat(prevCgpaInput.value);
    const prevSems = parseInt(prevSemsInput.value, 10) || 0;
    if (!isNaN(prevCgpa) && prevCgpa > 0 && prevSems > 0) {
      const cgpa = ((prevCgpa * prevSems) + sgpa) / (prevSems + 1);
      cgpaOut.textContent = cgpa.toFixed(2);
    } else {
      cgpaOut.textContent = sgpa.toFixed(2);
    }
  };

  const addRow = (name = '', credits = 4, grade = 9) => {
    const row = document.createElement('div');
    row.className = 'sgpa-row';
    row.style.cssText = 'display:grid;grid-template-columns:1fr 85px 135px 32px;gap:0.5rem;align-items:center;';
    row.innerHTML = `
      <input type="text" value="${name}" placeholder="Subject Name" style="padding:0.42rem 0.7rem;border-radius:8px;border:1px solid #D6CEC2;background:#FAF6F0;font-size:0.84rem;" />
      <input type="number" class="sgpa-cred" min="1" max="10" value="${credits}" title="Credits" style="padding:0.42rem 0.55rem;border-radius:8px;border:1px solid #D6CEC2;background:#FAF6F0;font-size:0.84rem;" />
      <select class="sgpa-grade" style="padding:0.42rem 0.55rem;border-radius:8px;border:1px solid #D6CEC2;background:#FAF6F0;font-size:0.84rem;">
        <option value="10" ${grade === 10 ? 'selected' : ''}>O (10 pts)</option>
        <option value="9" ${grade === 9 ? 'selected' : ''}>A+ (9 pts)</option>
        <option value="8" ${grade === 8 ? 'selected' : ''}>A (8 pts)</option>
        <option value="7" ${grade === 7 ? 'selected' : ''}>B+ (7 pts)</option>
        <option value="6" ${grade === 6 ? 'selected' : ''}>B (6 pts)</option>
        <option value="5" ${grade === 5 ? 'selected' : ''}>C (5 pts)</option>
        <option value="4" ${grade === 4 ? 'selected' : ''}>P (4 pts)</option>
        <option value="0" ${grade === 0 ? 'selected' : ''}>F (0 pts)</option>
      </select>
      <button type="button" title="Remove" style="border:none;background:transparent;color:#78716C;cursor:pointer;font-size:1rem;">✕</button>
    `;
    row.querySelector('.sgpa-cred').oninput = recalculate;
    row.querySelector('.sgpa-grade').onchange = recalculate;
    row.querySelector('button').onclick = () => {
      row.remove();
      recalculate();
    };
    rowsContainer.appendChild(row);
    recalculate();
  };

  defaultRows.forEach(r => addRow(r.name, r.credits, r.grade));
  card.querySelector('#addSgpaRowBtn').onclick = () => addRow('New Subject', 3, 9);
  prevCgpaInput.oninput = recalculate;
  prevSemsInput.oninput = recalculate;
}

// ------------------------------------------
// B. Skill Proficiency Radar Chart (HTML5 Canvas — Zero Dependencies)
// ------------------------------------------
async function initSkillRadarChart() {
  const path = window.location.pathname.toLowerCase();
  const showRadar = path.includes('career') || path.includes('dashboard') || document.body.innerText.includes('Skill Tracker');
  if (!showRadar || document.getElementById('skillRadarCard')) return;

  const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
  let skills = [];
  try {
    const res = await fetch(`${AI_API_BASE}/skills/${user.user_id || 1}`);
    const data = await res.json();
    if (Array.isArray(data) && data.length >= 3) skills = data.slice(0, 7);
  } catch (err) {
    console.warn('Radar skill fetch skipped:', err.message);
  }

  if (!skills.length) {
    skills = [
      { skill_name: 'Web Dev', proficiency_level: 85 },
      { skill_name: 'JavaScript', proficiency_level: 75 },
      { skill_name: 'Node & MySQL', proficiency_level: 65 },
      { skill_name: 'DSA', proficiency_level: 60 },
      { skill_name: 'Python', proficiency_level: 80 }
    ];
  }

  const mainContainer = document.querySelector('main, .main-content, .dashboard-grid, .content') || document.body;
  const card = document.createElement('div');
  card.id = 'skillRadarCard';
  card.style.cssText = 'background:#FFFDF9;border:1px solid #E7E0D4;border-radius:18px;padding:1.35rem 1.5rem;margin:1.25rem 0;box-shadow:0 4px 16px rgba(28,25,23,0.04);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1.25rem;';
  card.innerHTML = `
    <div style="flex:1;min-width:220px;">
      <h3 style="margin:0;font-size:1.05rem;">🕸️ Skill Proficiency Radar</h3>
      <p style="margin:0.3rem 0 0.85rem;font-size:0.82rem;color:#57534E;">Visual balance across your tracked technical stack from MySQL</p>
      <div style="display:flex;flex-direction:column;gap:0.35rem;font-size:0.83rem;">
        ${skills.map(s => `<div style="display:flex;justify-content:space-between;max-width:260px;"><span>• ${s.skill_name}</span><strong>${s.proficiency_level}%</strong></div>`).join('')}
      </div>
    </div>
    <canvas id="skillRadarCanvas" width="290" height="260" style="max-width:100%;"></canvas>
  `;
  mainContainer.appendChild(card);

  const canvas = card.querySelector('#skillRadarCanvas');
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = 84;
  const count = skills.length;
  const step = (Math.PI * 2) / count;

  // Draw concentric web rings (25%, 50%, 75%, 100%)
  for (let level = 1; level <= 4; level++) {
    const r = (radius / 4) * level;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = i * step - Math.PI / 2;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#E7E0D4';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Draw axis spokes & labels
  ctx.font = '600 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#1C1917';
  ctx.textAlign = 'center';
  skills.forEach((s, i) => {
    const angle = i * step - Math.PI / 2;
    const xEnd = cx + radius * Math.cos(angle);
    const yEnd = cy + radius * Math.sin(angle);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(xEnd, yEnd);
    ctx.strokeStyle = '#E7E0D4';
    ctx.stroke();

    const lx = cx + (radius + 24) * Math.cos(angle);
    const ly = cy + (radius + 16) * Math.sin(angle) + 4;
    ctx.fillText(s.skill_name.slice(0, 14), lx, ly);
  });

  // Draw student proficiency polygon
  ctx.beginPath();
  skills.forEach((s, i) => {
    const val = Math.min(100, Math.max(0, Number(s.proficiency_level) || 0)) / 100;
    const angle = i * step - Math.PI / 2;
    const x = cx + radius * val * Math.cos(angle);
    const y = cy + radius * val * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(28, 25, 23, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw data points
  skills.forEach((s, i) => {
    const val = Math.min(100, Math.max(0, Number(s.proficiency_level) || 0)) / 100;
    const angle = i * step - Math.PI / 2;
    const x = cx + radius * val * Math.cos(angle);
    const y = cy + radius * val * Math.sin(angle);
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1C1917';
    ctx.fill();
  });
}

// ------------------------------------------
// C. One-Click Resume Export (Print-Ready PDF from Live MySQL Data)
// ------------------------------------------
function initResumeExport() {
  if (document.getElementById('exportResumeBtn')) return;

  const btn = document.createElement('button');
  btn.id = 'exportResumeBtn';
  btn.type = 'button';
  btn.innerHTML = '📄 Export Resume PDF';
  btn.style.cssText = 'background:#1C1917;color:#FAF6F0;border:1px solid #1C1917;padding:0.48rem 1rem;border-radius:999px;cursor:pointer;font-size:0.82rem;font-weight:600;box-shadow:0 4px 12px rgba(28,25,23,0.12);';
  btn.onclick = generateResumePreview;

  // Place it in the top header bar next to the search bar / bell, or float bottom-right above Ask AI Mentor
  const topHeader = document.querySelector('header, .top-bar, .header');
  if (topHeader) {
    btn.style.marginRight = '0.75rem';
    topHeader.insertBefore(btn, topHeader.lastElementChild);
  } else {
    btn.style.cssText += 'position:fixed;bottom:4.6rem;right:1.5rem;z-index:9998;';
    document.body.appendChild(btn);
  }
}

async function generateResumePreview() {
  const btn = document.getElementById('exportResumeBtn');
  const origText = btn.innerHTML;
  btn.innerHTML = '⏳ Building Resume...';

  try {
    const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{"user_id":1}');
    const uid = user.user_id || 1;

    const [subjectsRes, skillsRes, internsRes] = await Promise.all([
      fetch(`${AI_API_BASE}/subjects/${uid}`),
      fetch(`${AI_API_BASE}/skills/${uid}`),
      fetch(`${AI_API_BASE}/internships/${uid}`)
    ]);

    const subjects = await subjectsRes.json();
    const skills = await skillsRes.json();
    const internships = await internsRes.json();
    const ghUser = localStorage.getItem('studentsphere_github') || '';

    const resumeWindow = window.open('', '_blank', 'width=850,height=950');
    resumeWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${user.name || 'Student'} - Resume</title>
        <style>
          body { font-family: 'Segoe UI', system-ui, sans-serif; color: #1C1917; max-width: 760px; margin: 2rem auto; padding: 0 1.5rem; line-height: 1.5; }
          header { border-bottom: 2px solid #1C1917; padding-bottom: 0.75rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; }
          h1 { margin: 0; font-size: 1.85rem; letter-spacing: -0.5px; }
          .sub { color: #57534E; font-size: 0.92rem; margin-top: 0.2rem; }
          h2 { font-size: 1rem; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #D6CEC2; padding-bottom: 0.25rem; margin: 1.35rem 0 0.65rem; }
          .skills-grid { display: flex; flex-wrap: wrap; gap: 0.5rem; }
          .skill-pill { background: #F5F0E6; border: 1px solid #D6CEC2; padding: 0.25rem 0.7rem; border-radius: 999px; font-size: 0.85rem; }
          .item { margin-bottom: 0.75rem; }
          .item-head { display: flex; justify-content: space-between; font-weight: 700; font-size: 0.95rem; }
          .no-print { background: #1C1917; color: #FAF6F0; border: none; padding: 0.6rem 1.25rem; border-radius: 999px; cursor: pointer; font-weight: 600; margin-bottom: 1.25rem; }
          @media print { .no-print { display: none; } body { margin: 0.5rem auto; } }
        </style>
      </head>
      <body>
        <button class="no-print" onclick="window.print()">🖨️ Save as PDF / Print Resume</button>
        <header>
          <div>
            <h1>${user.name || 'Varshitha C S'}</h1>
            <div class="sub">${user.department || 'Information Science & Engineering'} • ${user.college || 'Dayananda Sagar Academy of Technology and Management'} (Sem ${user.semester || '3'})</div>
          </div>
          <div style="text-align:right;font-size:0.86rem;color:#44403C;">
            <div>${user.email || 'student@studentsphere.edu'}</div>
            ${ghUser ? `<div>github.com/${ghUser}</div>` : ''}
          </div>
        </header>

        <h2>Technical Skills</h2>
        <div class="skills-grid">
          ${Array.isArray(skills) && skills.length
            ? skills.map(s => `<span class="skill-pill"><b>${s.skill_name}</b> (${s.proficiency_level}%)</span>`).join('')
            : '<span class="skill-pill">Python</span><span class="skill-pill">JavaScript</span><span class="skill-pill">Node.js & MySQL</span>'}
        </div>

        <h2>Internship & Career Experience</h2>
        ${Array.isArray(internships) && internships.length
          ? internships.map(i => `
              <div class="item">
                <div class="item-head">
                  <span>${i.role} — ${i.company_name}</span>
                  <span style="font-weight:500;color:#57534E;">Status: ${i.application_status}</span>
                </div>
                <div style="font-size:0.88rem;color:#44403C;">Applied on ${new Date(i.application_date).toLocaleDateString()} • Tracked via StudentSphere Career Pipeline</div>
              </div>
            `).join('')
          : '<div class="item">Actively building full-stack projects and preparing for software engineering internships.</div>'}

        <h2>Relevant Academic Coursework</h2>
        <ul style="margin:0.4rem 0;padding-left:1.2rem;font-size:0.92rem;">
          ${Array.isArray(subjects) && subjects.length
            ? subjects.map(s => `<li><b>${s.subject_name}</b>${s.faculty_name ? ` (Faculty: ${s.faculty_name})` : ''}</li>`).join('')
            : '<li>Data Structures & Algorithms</li><li>Operating Systems</li><li>Web Programming (PBL)</li>'}
        </ul>

        <h2>Featured Project</h2>
        <div class="item">
          <div class="item-head"><span>StudentSphere — AI-Powered Academic & Career Portal</span><span>Full-Stack Web App</span></div>
          <div style="font-size:0.88rem;color:#44403C;">Built an integrated student productivity platform using HTML, CSS, JavaScript, Node.js, Express.js, MySQL, and Google Gemini AI for automated study scheduling, cover letter generation, and readiness scoring.</div>
        </div>
      </body>
      </html>
    `);
    resumeWindow.document.close();
  } catch (err) {
    alert('Could not generate resume: ' + err.message);
  } finally {
    btn.innerHTML = origText;
  }
}