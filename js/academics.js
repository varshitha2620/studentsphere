// js/academics.js

document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  const userId = user.user_id || 1;

  let subjects = [];
  let assignments = [];
  let schedules = [];

  const subjectForm = document.getElementById('subjectForm');
  const subjectIdInput = document.getElementById('subjectId');
  const subjectNameInput = document.getElementById('subjectName');
  const facultyNameInput = document.getElementById('facultyName');
  const subjectBtn = document.getElementById('subjectBtn');
  const subjectCancelBtn = document.getElementById('subjectCancel');
  const subjectBody = document.getElementById('subjectBody');

  const assignmentForm = document.getElementById('assignmentForm');
  const asgTitleInput = document.getElementById('asgTitle');
  const asgSubjectSelect = document.getElementById('asgSubject');
  const asgDueInput = document.getElementById('asgDue');
  const asgDescInput = document.getElementById('asgDesc');
  const asgSearch = document.getElementById('asgSearch');
  const asgFilter = document.getElementById('asgFilter');
  const asgBody = document.getElementById('asgBody');

  const scheduleForm = document.getElementById('scheduleForm');
  const schActivityInput = document.getElementById('schActivity');
  const schDateInput = document.getElementById('schDate');
  const schStartInput = document.getElementById('schStart');
  const schEndInput = document.getElementById('schEnd');
  const schBody = document.getElementById('schBody');

  // ==========================================
  // 1. SUBJECTS (MySQL API)
  // ==========================================
  async function loadSubjects() {
    const res = await fetch(`${API_BASE}/subjects/${userId}`);
    subjects = await res.json();
    renderSubjects();
  }

  function renderSubjects() {
    subjectBody.innerHTML = '';
    if (subjects.length === 0) {
      subjectBody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:#7c715e;">No subjects added yet.</td></tr>`;
      populateSubjectDropdown();
      return;
    }

    subjects.forEach((subj) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${escapeHtml(subj.subject_name)}</strong></td>
        <td>${escapeHtml(subj.faculty_name || '—')}</td>
        <td>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; margin-right: 4px;" onclick="editSubject(${subj.subject_id})">Edit</button>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; color: #a96346;" onclick="deleteSubject(${subj.subject_id})">Delete</button>
        </td>
      `;
      subjectBody.appendChild(tr);
    });

    populateSubjectDropdown();
  }

  function populateSubjectDropdown() {
    if (!asgSubjectSelect) return;
    const currentVal = asgSubjectSelect.value;
    asgSubjectSelect.innerHTML = '<option value="">Select subject</option>';
    subjects.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.subject_id;
      opt.textContent = s.subject_name;
      asgSubjectSelect.appendChild(opt);
    });
    if (currentVal) asgSubjectSelect.value = currentVal;
  }

  subjectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const subject_name = subjectNameInput.value.trim();
    const faculty_name = facultyNameInput.value.trim();
    const editId = subjectIdInput.value;
    if (!subject_name) return;

    if (editId) {
      await fetch(`${API_BASE}/subjects/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject_name, faculty_name })
      });
      resetSubjectForm();
    } else {
      await fetch(`${API_BASE}/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, subject_name, faculty_name })
      });
      subjectForm.reset();
    }

    await loadSubjects();
  });

  window.editSubject = function (id) {
    const subj = subjects.find((s) => s.subject_id === id);
    if (!subj) return;
    subjectIdInput.value = subj.subject_id;
    subjectNameInput.value = subj.subject_name;
    facultyNameInput.value = subj.faculty_name || '';
    subjectBtn.textContent = 'Update Subject';
    subjectCancelBtn.hidden = false;
  };

  subjectCancelBtn.addEventListener('click', resetSubjectForm);

  function resetSubjectForm() {
    subjectIdInput.value = '';
    subjectForm.reset();
    subjectBtn.textContent = 'Add Subject';
    subjectCancelBtn.hidden = true;
  }

  window.deleteSubject = async function (id) {
    if (!confirm('Are you sure you want to delete this subject?')) return;
    await fetch(`${API_BASE}/subjects/${id}`, { method: 'DELETE' });
    await loadSubjects();
    await loadAssignments();
  };

  // ==========================================
  // 2. ASSIGNMENTS (MySQL API)
  // ==========================================
  async function loadAssignments() {
    const res = await fetch(`${API_BASE}/assignments/${userId}`);
    assignments = await res.json();
    renderAssignments();
  }

  function renderAssignments() {
    asgBody.innerHTML = '';
    const searchTerm = (asgSearch.value || '').toLowerCase().trim();
    const filterStatus = asgFilter.value;

    const filtered = assignments.filter((a) => {
      const matchesSearch = a.title.toLowerCase().includes(searchTerm) ||
        (a.description && a.description.toLowerCase().includes(searchTerm));
      const matchesFilter = !filterStatus || a.status === filterStatus;
      return matchesSearch && matchesFilter;
    });

    if (filtered.length === 0) {
      asgBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#7c715e;">No assignments found.</td></tr>`;
      return;
    }

    filtered.forEach((asg) => {
      const tr = document.createElement('tr');
      const isCompleted = asg.status === 'Completed';
      const badgeClass = isCompleted ? 'badge-completed' : 'badge-pending';
      const dueStr = String(asg.due_date).split('T')[0];

      tr.innerHTML = `
        <td>
          <strong>${escapeHtml(asg.title)}</strong>
          ${asg.description ? `<div style="font-size:0.78rem; color:#7c715e;">${escapeHtml(asg.description)}</div>` : ''}
        </td>
        <td>${escapeHtml(asg.subject_name || '—')}</td>
        <td>${escapeHtml(dueStr)}</td>
        <td><span class="badge ${badgeClass}">${asg.status}</span></td>
        <td>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; margin-right: 4px;" onclick="toggleAssignmentStatus(${asg.assignment_id}, '${asg.status}')">
            ${isCompleted ? 'Mark Pending' : 'Mark Done'}
          </button>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; color: #a96346;" onclick="deleteAssignment(${asg.assignment_id})">
            Delete
          </button>
        </td>
      `;
      asgBody.appendChild(tr);
    });
  }

  assignmentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = asgTitleInput.value.trim();
    const subject_id = asgSubjectSelect.value || null;
    const due_date = asgDueInput.value;
    const description = asgDescInput.value.trim();
    if (!title || !due_date) return;

    await fetch(`${API_BASE}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, subject_id, title, description, due_date })
    });

    assignmentForm.reset();
    await loadAssignments();
  });

  window.toggleAssignmentStatus = async function (id, currentStatus) {
    const status = currentStatus === 'Completed' ? 'Pending' : 'Completed';
    await fetch(`${API_BASE}/assignments/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    await loadAssignments();
  };

  window.deleteAssignment = async function (id) {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    await fetch(`${API_BASE}/assignments/${id}`, { method: 'DELETE' });
    await loadAssignments();
  };

  if (asgSearch) asgSearch.addEventListener('input', renderAssignments);
  if (asgFilter) asgFilter.addEventListener('change', renderAssignments);

  // ==========================================
  // 3. STUDY SCHEDULE (MySQL API)
  // ==========================================
  async function loadSchedules() {
    const res = await fetch(`${API_BASE}/schedules/${userId}`);
    schedules = await res.json();
    renderSchedules();
  }

  function renderSchedules() {
    schBody.innerHTML = '';
    if (schedules.length === 0) {
      schBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#7c715e;">No study activities scheduled.</td></tr>`;
      return;
    }

    schedules.forEach((sch) => {
      const tr = document.createElement('tr');
      const dateStr = String(sch.study_date).split('T')[0];
      const startStr = String(sch.start_time).slice(0, 5);
      const endStr = String(sch.end_time).slice(0, 5);

      tr.innerHTML = `
        <td><strong>${escapeHtml(sch.activity_name)}</strong></td>
        <td>${escapeHtml(dateStr)}</td>
        <td>${escapeHtml(startStr)} - ${escapeHtml(endStr)}</td>
        <td>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; color: #a96346;" onclick="deleteSchedule(${sch.schedule_id})">
            Delete
          </button>
        </td>
      `;
      schBody.appendChild(tr);
    });
  }

  scheduleForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const activity_name = schActivityInput.value.trim();
    const study_date = schDateInput.value;
    const start_time = schStartInput.value;
    const end_time = schEndInput.value;
    if (!activity_name || !study_date || !start_time || !end_time) return;

    await fetch(`${API_BASE}/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, activity_name, study_date, start_time, end_time })
    });

    scheduleForm.reset();
    await loadSchedules();
  });

  window.deleteSchedule = async function (id) {
    if (!confirm('Are you sure you want to delete this scheduled session?')) return;
    await fetch(`${API_BASE}/schedules/${id}`, { method: 'DELETE' });
    await loadSchedules();
  };

  // Initial Load from MySQL
  loadSubjects();
  loadAssignments();
  loadSchedules();
});
