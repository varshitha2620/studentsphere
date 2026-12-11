// js/profile.js

document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  const userId = user.user_id || 1;

  document.getElementById('name').value = user.name || '';
  document.getElementById('email').value = user.email || '';
  document.getElementById('department').value = user.department || '';
  document.getElementById('college').value = user.college || '';
  document.getElementById('semester').value = user.semester || '';

  document.getElementById('profileForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const department = document.getElementById('department').value.trim();
    const college = document.getElementById('college').value.trim();
    const semester = document.getElementById('semester').value;

    try {
      const res = await fetch(`${API_BASE}/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, department, college, semester })
      });

      if (!res.ok) {
        return showMessage('msg', 'Failed to update profile in database.', 'error');
      }

      const updated = { ...user, name, department, college, semester };
      localStorage.setItem('currentUser', JSON.stringify(updated));
      showMessage('msg', 'Profile saved to MySQL database!', 'success');
    } catch (err) {
      showMessage('msg', 'Cannot connect to backend server.', 'error');
    }
  });
});
