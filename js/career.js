// js/career.js

document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  const userId = user.user_id || 1;

  let skills = [];
  let internships = [];

  const skillForm = document.getElementById('skillForm');
  const skillName = document.getElementById('skillName');
  const skillLevel = document.getElementById('skillLevel');
  const levelOut = document.getElementById('levelOut');
  const skillBody = document.getElementById('skillBody');

  const internForm = document.getElementById('internForm');
  const companyInput = document.getElementById('company');
  const roleInput = document.getElementById('role');
  const appDateInput = document.getElementById('appDate');
  const appStatusSelect = document.getElementById('appStatus');
  const intSearch = document.getElementById('intSearch');
  const intFilter = document.getElementById('intFilter');
  const intBody = document.getElementById('intBody');

  skillLevel.addEventListener('input', () => {
    levelOut.textContent = skillLevel.value;
  });

  // ==========================================
  // 1. SKILLS (MySQL API)
  // ==========================================
  async function loadSkills() {
    const res = await fetch(`${API_BASE}/skills/${userId}`);
    skills = await res.json();
    renderSkills();
  }

  function renderSkills() {
    skillBody.innerHTML = '';
    if (!skills.length) {
      skillBody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:#7c715e;">No skills added yet.</td></tr>';
      return;
    }
    skills.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${escapeHtml(s.skill_name)}</strong></td>
        <td style="min-width:180px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="bar-track" style="flex:1;"><div class="bar-fill fill-purple" style="width:${s.proficiency_level}%"></div></div>
            <span style="font-weight:700; font-size:0.8rem;">${s.proficiency_level}%</span>
          </div>
        </td>
        <td>
          <input type="range" min="0" max="100" step="5" value="${s.proficiency_level}" onchange="updateSkillLevel(${s.skill_id}, this.value)" style="max-width:140px;" />
        </td>
        <td>
          <button class="btn ghost" style="padding:5px 12px; font-size:0.78rem; color:#a96346;" onclick="deleteSkill(${s.skill_id})">Delete</button>
        </td>
      `;
      skillBody.appendChild(tr);
    });
  }

  skillForm.addEventListener('submit', async e => {
    e.preventDefault();
    const skill_name = skillName.value.trim();
    const proficiency_level = Number(skillLevel.value);
    if (!skill_name) return;

    await fetch(`${API_BASE}/skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, skill_name, proficiency_level })
    });

    skillForm.reset();
    levelOut.textContent = '50';
    await loadSkills();
  });

  window.updateSkillLevel = async function(id, newVal) {
    await fetch(`${API_BASE}/skills/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proficiency_level: Number(newVal) })
    });
    await loadSkills();
  };

  window.deleteSkill = async function(id) {
    await fetch(`${API_BASE}/skills/${id}`, { method: 'DELETE' });
    await loadSkills();
  };

  // ==========================================
  // 2. INTERNSHIPS (MySQL API)
  // ==========================================
  async function loadInternships() {
    const res = await fetch(`${API_BASE}/internships/${userId}`);
    internships = await res.json();
    renderInternships();
  }

  function renderInternships() {
    intBody.innerHTML = '';
    const query = (intSearch.value || '').toLowerCase();
    const statusFilter = intFilter.value;

    const filtered = internships.filter(item => {
      const matchText = item.company_name.toLowerCase().includes(query) || item.role.toLowerCase().includes(query);
      const matchStatus = !statusFilter || item.application_status === statusFilter;
      return matchText && matchStatus;
    });

    if (!filtered.length) {
      intBody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#7c715e;">No internship applications found.</td></tr>';
      return;
    }

    filtered.forEach(item => {
      const tr = document.createElement('tr');
      const dateStr = String(item.application_date).split('T')[0];
      tr.innerHTML = `
        <td><strong>${escapeHtml(item.company_name)}</strong></td>
        <td>${escapeHtml(item.role)}</td>
        <td>${escapeHtml(dateStr)}</td>
        <td><span class="badge badge-${item.application_status.toLowerCase()}">${item.application_status}</span></td>
        <td>
          <select onchange="updateInternStatus(${item.internship_id}, this.value)" style="padding:6px 10px; font-size:0.8rem; max-width:130px;">
            ${['Saved', 'Applied', 'Interview', 'Selected', 'Rejected'].map(st =>
              `<option ${item.application_status === st ? 'selected' : ''}>${st}</option>`
            ).join('')}
          </select>
        </td>
        <td>
          <button class="btn ghost" style="padding:5px 12px; font-size:0.78rem; color:#a96346;" onclick="deleteInternship(${item.internship_id})">Delete</button>
        </td>
      `;
      intBody.appendChild(tr);
    });
  }

  internForm.addEventListener('submit', async e => {
    e.preventDefault();
    const company_name = companyInput.value.trim();
    const role = roleInput.value.trim();
    const application_date = appDateInput.value;
    const application_status = appStatusSelect.value;
    if (!company_name || !role || !application_date) return;

    await fetch(`${API_BASE}/internships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, company_name, role, application_date, application_status })
    });

    internForm.reset();
    await loadInternships();
  });

  window.updateInternStatus = async function(id, application_status) {
    await fetch(`${API_BASE}/internships/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ application_status })
    });
    await loadInternships();
  };

  window.deleteInternship = async function(id) {
    await fetch(`${API_BASE}/internships/${id}`, { method: 'DELETE' });
    await loadInternships();
  };

  intSearch.addEventListener('input', renderInternships);
  intFilter.addEventListener('change', renderInternships);

  loadSkills();
  loadInternships();
});
