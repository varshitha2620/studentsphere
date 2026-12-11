// js/dashboard.js

document.addEventListener('DOMContentLoaded', async () => {
  const user = getCurrentUser();
  const userId = user.user_id || 1;

  if (user.name) {
    document.getElementById('welcome').textContent = `Hello, ${user.name}!`;
    document.getElementById('userAvatar').textContent = user.name.charAt(0).toUpperCase();
  }

  try {
    const [subjRes, asgRes, skillRes, intRes, schRes] = await Promise.all([
      fetch(`${API_BASE}/subjects/${userId}`),
      fetch(`${API_BASE}/assignments/${userId}`),
      fetch(`${API_BASE}/skills/${userId}`),
      fetch(`${API_BASE}/internships/${userId}`),
      fetch(`${API_BASE}/schedules/${userId}`)
    ]);

    const subjects = await subjRes.json();
    const assignments = await asgRes.json();
    const skills = await skillRes.json();
    const internships = await intRes.json();
    const schedules = await schRes.json();

    const pending = assignments.filter(a => a.status !== 'Completed');
    const completed = assignments.filter(a => a.status === 'Completed');

    document.getElementById('statSubjects').textContent = subjects.length;
    document.getElementById('statPending').textContent = pending.length;
    document.getElementById('statSkills').textContent = skills.length;
    document.getElementById('statApps').textContent = internships.length;
    document.getElementById('notifCount').textContent = pending.length;
    document.getElementById('activitySummary').textContent =
      `You have ${pending.length} pending assignment(s) and ${schedules.length} study session(s) scheduled.`;

    const pct = assignments.length ? Math.round((completed.length / assignments.length) * 100) : 0;
    document.getElementById('asgPct').textContent = `${pct}%`;

    const avgSkill = skills.length
      ? Math.round(skills.reduce((sum, s) => sum + Number(s.proficiency_level), 0) / skills.length)
      : 0;
    document.getElementById('avgSkillBig').textContent = `${avgSkill}%`;
    document.getElementById('statSkillsLabel').textContent = `${skills.length} technical skills`;

    const topSkillBars = document.getElementById('topSkillBars');
    const barClasses = ['fill-mint', 'fill-purple', 'fill-amber'];
    if (skills.length > 0) {
      topSkillBars.innerHTML = skills.slice(0, 3).map((s, idx) => `
        <div class="skill-bar-item">
          <div class="top"><span>${escapeHtml(s.skill_name)}</span><span>${s.proficiency_level}%</span></div>
          <div class="bar-track"><div class="bar-fill ${barClasses[idx % 3]}" style="width:${s.proficiency_level}%"></div></div>
        </div>
      `).join('');
    }

    document.getElementById('statAppsBadge').textContent = `${internships.length} Apps`;
    const latestCard = document.getElementById('latestInternshipCard');
    if (internships.length > 0) {
      const latest = internships[0]; // Ordered DESC by application_date
      const dateStr = String(latest.application_date).split('T')[0];
      latestCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4>${escapeHtml(latest.role)}</h4>
          <span class="badge badge-${latest.application_status.toLowerCase()}">${latest.application_status}</span>
        </div>
        <p>${escapeHtml(latest.company_name)} &bull; Applied ${dateStr}</p>
      `;
    }

    // Mini Calendar Strip
    const calStrip = document.getElementById('calendarStrip');
    const now = new Date();
    document.getElementById('currentMonthLabel').textContent =
      now.toLocaleString('default', { month: 'long', year: 'numeric' });
    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());

    let calHTML = days.map(d => `<div class="cal-day-name">${d}</div>`).join('');
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const isToday = d.toDateString() === now.toDateString();
      calHTML += `<div class="cal-date ${isToday ? 'active-day' : ''}">${d.getDate()}</div>`;
    }
    calStrip.innerHTML = calHTML;

    // Timeline Feed
    const timeline = document.getElementById('timelineFeed');
    const items = [
      ...pending.map(a => ({
        time: `Due ${String(a.due_date).split('T')[0]}`,
        title: a.title,
        tag: a.subject_name || 'Assignment',
        badge: 'badge-pending'
      })),
      ...schedules.map(s => ({
        time: `${String(s.study_date).split('T')[0]} • ${String(s.start_time).slice(0, 5)} - ${String(s.end_time).slice(0, 5)}`,
        title: s.activity_name,
        tag: 'Study Session',
        badge: 'badge-applied'
      }))
    ];

    timeline.innerHTML = items.length
      ? items.slice(0, 5).map(item => `
          <li class="timeline-item">
            <div class="timeline-time">${escapeHtml(item.time)}</div>
            <div class="timeline-title">${escapeHtml(item.title)}</div>
            <div class="timeline-meta"><span class="badge ${item.badge}">${escapeHtml(item.tag)}</span></div>
          </li>
        `).join('')
      : '<li style="color:#7c715e; font-size:0.85rem;">No upcoming deadlines or sessions.</li>';

  } catch (err) {
    console.error('Error loading dashboard from API:', err);
  }
});
