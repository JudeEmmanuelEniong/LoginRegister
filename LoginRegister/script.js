document.addEventListener("DOMContentLoaded", function () {

  // PAGE SWITCH
  function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    window.scrollTo(0, 0);
  }
  window.showPage = showPage;

  // TOGGLE PASSWORD
  window.togglePassword = function(inputId, icon) {
    const input = document.getElementById(inputId);
    input.type = input.type === 'password' ? 'text' : 'password';
    icon.classList.toggle('visible');
  };

  // TOAST
  window.showToast = function(message, type = "success") {
    const toast = document.getElementById("toast");
    if (!toast) return;
    const icon = type === 'success' ? '✅' : '❌';
    toast.innerHTML = `<span style="font-size:1.1rem;">${icon}</span> ${message}`;
    toast.className = "toast show " + type;
    setTimeout(() => { toast.className = "toast"; }, 3000);
  };

  // LOGIN
  window.doLogin = function() {
    const id   = document.getElementById('loginId').value.trim();
    const pass = document.getElementById('loginPass').value;

    if (!id || !pass) {
      showToast('Please enter ID and password.', 'error');
      return;
    }

    fetch('login.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, password: pass })
    })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        if (data.role === 'admin') {
          showPage('adminPage');
          updateStats();
          renderAnnouncements();
          showToast(data.message, 'success');
        } else if (data.role === 'student') {
          localStorage.setItem('loggedStudent', JSON.stringify(data.student));
          showPage('studentPage');
          loadStudentDashboard();
          showToast(data.message, 'success');
        }
      } else {
        showToast(data.message, 'error');
      }
    })
    .catch(() => showToast('Connection error. Make sure XAMPP is running.', 'error'));
  };

  // REGISTER
  const form = document.getElementById("registerForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const id      = document.getElementById("regId").value.trim();
      const last    = document.getElementById("regLast").value.trim();
      const first   = document.getElementById("regFirst").value.trim();
      const middle  = document.getElementById("regMiddle").value.trim();
      const level   = document.getElementById("regLevel").value;
      const course  = document.getElementById("regCourse").value;
      const email   = document.getElementById("regEmail").value.trim();
      const pass    = document.getElementById("regPass").value;
      const repeat  = document.getElementById("regRepeatPass").value;
      const address = document.getElementById("regAddress").value.trim();

      if (!id)           { showToast("ID Number is required!", "error"); return; }
      if (!last)         { showToast("Last Name is required!", "error"); return; }
      if (!first)        { showToast("First Name is required!", "error"); return; }
      if (!email)        { showToast("Email is required!", "error"); return; }
      if (!pass)         { showToast("Password is required!", "error"); return; }
      if (pass !== repeat) { showToast("Passwords do not match!", "error"); return; }
      if (course === "") { showToast("Please select a course!", "error"); return; }

      fetch('register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, last, first, middle, level, course, email, password: pass, address })
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          showToast(data.message, 'success');
          form.reset();
          setTimeout(() => showPage("loginPage"), 1500);
        } else {
          showToast(data.message, 'error');
        }
      })
      .catch(() => showToast('Connection error. Make sure XAMPP is running.', 'error'));
    });
  }

});

/* ══ ADMIN DATA ══ */
let students      = [];
let sitins        = [];
let announcements = [];
let chartInstance = null;

/* ══ LOGOUT ══ */
window.doLogout = function() {
  if (window._pollInterval) { clearInterval(window._pollInterval); window._pollInterval = null; }
  localStorage.removeItem('loggedStudent');
  showPage('loginPage');
  showToast('Logged out successfully.', 'success');
};

/* ══ ADMIN TABS ══ */
window.showAdminTab = function(tabId) {
  document.querySelectorAll('.admin-tab').forEach(t => t.style.display = 'none');
  document.getElementById(tabId).style.display = 'block';
  document.querySelectorAll('.admin-link').forEach(l => l.classList.remove('active-tab'));
  if (tabId === 'tabStudents')    { loadStudents(); }
  if (tabId === 'tabViewSitin')   { loadSitins(); }
  if (tabId === 'tabReports')     { renderReportsChart(); }
  if (tabId === 'tabHome')        { updateStats(); renderAnnouncements(); }
  if (tabId === 'tabAdminReservation') { loadAdminReservations(); filterReservations('All'); }
  if (tabId === 'tabFeedback')    { loadFeedback(); }
  if (tabId === 'tabLeaderboard') { loadLeaderboard('points'); }
  if (tabId === 'tabAnalytics')   { loadAnalytics(); }
  if (tabId === 'tabRewards')     { loadRewards(); }
};

/* ══ MODAL HELPERS ══ */
window.closeModal = function(id) {
  document.getElementById(id).classList.remove('open');
};
function openModal(id) {
  document.getElementById(id).classList.add('open');
}

/* ══════════════════════════════════════════════════════
   LOAD STUDENTS
══════════════════════════════════════════════════════ */
function loadStudents() {
  fetch('students.php?action=getAll')
  .then(res => res.json())
  .then(data => {
    students = data.students || [];
    renderStudents();
    updateStats();
  })
  .catch(() => showToast('Failed to load students.', 'error'));
}

/* ══════════════════════════════════════════════════════
   LOAD SITINS
══════════════════════════════════════════════════════ */
function loadSitins() {
  fetch('sitin.php?action=getAll')
  .then(res => res.json())
  .then(data => {
    sitins = data.sitins || [];
    renderSitins();
  })
  .catch(() => showToast('Failed to load sit-ins.', 'error'));
}

/* ══════════════════════════════════════════════════════
   STATS
══════════════════════════════════════════════════════ */
function updateStats() {
  fetch('students.php?action=stats')
  .then(res => res.json())
  .then(data => {
    document.getElementById('statRegistered').textContent = data.registered || 0;
    document.getElementById('statCurrent').textContent   = data.current    || 0;
    document.getElementById('statTotal').textContent     = data.total      || 0;
    renderPurposeChart(data.purposes || []);
  })
  .catch(() => {
    document.getElementById('statRegistered').textContent = 0;
    document.getElementById('statCurrent').textContent   = 0;
    document.getElementById('statTotal').textContent     = 0;
  });
}

/* ══════════════════════════════════════════════════════
   PIE CHART
══════════════════════════════════════════════════════ */
function renderPurposeChart(purposes) {
  const labels = purposes.map(p => p.purpose);
  const counts = purposes.map(p => p.count);
  const colors = ['#4e73df','#e74a3b','#f6c23e','#1cc88a','#36b9cc','#858796'];

  if (chartInstance) chartInstance.destroy();
  const ctx = document.getElementById('purposeChart');
  if (!ctx) return;

  chartInstance = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels.length ? labels : ['No Data'],
      datasets: [{ data: counts.length ? counts : [1], backgroundColor: colors }]
    },
    options: {
      plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } }
    }
  });
}

/* ══════════════════════════════════════════════════════
   ANNOUNCEMENTS
══════════════════════════════════════════════════════ */
window.postAnnouncement = function() {
  const txt = document.getElementById('annInput').value.trim();
  if (!txt) { showToast('Please enter an announcement.', 'error'); return; }

  fetch('announcements.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'post', message: txt })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      document.getElementById('annInput').value = '';
      renderAnnouncements();
      showToast('Announcement posted!', 'success');
    }
  })
  .catch(() => showToast('Failed to post announcement.', 'error'));
};

function renderAnnouncements() {
  fetch('announcements.php?action=getAll')
  .then(res => res.json())
  .then(data => {
    const c = document.getElementById('annContainer');
    if (!c) return;
    const list = data.announcements || [];
    if (list.length === 0) {
      c.innerHTML = '<p style="color:#888;font-size:0.85rem;">No announcements yet.</p>';
      return;
    }
    c.innerHTML = list.map(a => `
      <div class="ann-item" style="position:relative;padding-right:90px;">
        <div class="ann-meta">${a.posted_by} | ${a.posted_at}</div>
        <div class="ann-text">${a.message}</div>
        <button onclick="deleteAnnouncement(${a.id})"
          title="Delete announcement"
          style="position:absolute;top:8px;right:8px;
                 background:#fdecea;border:1px solid #f87171;border-radius:6px;
                 cursor:pointer;font-size:0.78rem;font-family:'DM Sans',sans-serif;
                 font-weight:700;color:#b91c1c;padding:3px 9px;
                 transition:all 0.2s;letter-spacing:0.02em;"
          onmouseover="this.style.background='#b91c1c';this.style.color='#fff'"
          onmouseout="this.style.background='#fdecea';this.style.color='#b91c1c'">
          🗑 Delete
        </button>
      </div>
    `).join('');
  })
  .catch(() => {});
}

window.deleteAnnouncement = function(id) {
  if (!confirm('Delete this announcement?')) return;
  fetch('announcements.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'delete', id })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      renderAnnouncements();
      showToast('Announcement deleted.', 'success');
    } else {
      showToast(data.message || 'Failed to delete.', 'error');
    }
  })
  .catch(() => showToast('Connection error.', 'error'));
};

/* ══════════════════════════════════════════════════════
   SEARCH STUDENT
══════════════════════════════════════════════════════ */
window.openSearchModal = function() {
  document.getElementById('searchInput').value = '';
  document.getElementById('searchResult').innerHTML = '';
  openModal('searchModal');
};

window.searchStudent = function() {
  const q = document.getElementById('searchInput').value.trim();
  if (!q) { showToast('Enter a name or ID to search.', 'error'); return; }

  fetch(`students.php?action=search&q=${encodeURIComponent(q)}`)
  .then(res => res.json())
  .then(data => {
    const box   = document.getElementById('searchResult');
    const found = data.students || [];
    if (found.length === 0) {
      box.innerHTML = '<p style="color:#e74c3c;">No student found.</p>';
      return;
    }
    box.innerHTML = found.map(s => `
      <div style="border:1px solid #eee;padding:10px;border-radius:6px;margin-bottom:8px;
                  display:flex;justify-content:space-between;align-items:center;">
        <div>
          <strong>${s.id}</strong> — ${s.last_name}, ${s.first_name}<br>
          <small style="color:#888;">${s.course} | Year ${s.year_level} | Sessions: ${s.sessions}</small>
        </div>
        <button class="btn-blue"
          onclick="loadSitIn('${s.id}','${s.last_name}, ${s.first_name}','${s.sessions}')">
          Sit In
        </button>
      </div>
    `).join('');
  })
  .catch(() => showToast('Search failed.', 'error'));
};

/* ══════════════════════════════════════════════════════
   SIT-IN MODAL
══════════════════════════════════════════════════════ */
window.openSitInModal = function() {
  document.getElementById('siId').value      = '';
  document.getElementById('siName').value    = '';
  document.getElementById('siSession').value = '';
  document.getElementById('siPurpose').value = '';
  document.getElementById('siLab').value     = '';
  openModal('sitInModal');
};

window.loadSitIn = function(id, name, sessions) {
  document.getElementById('siId').value      = id;
  document.getElementById('siName').value    = name;
  document.getElementById('siSession').value = sessions;
  closeModal('searchModal');
  openModal('sitInModal');
};

window.confirmSitIn = function() {
  const id      = document.getElementById('siId').value;
  const purpose = document.getElementById('siPurpose').value;
  const lab     = document.getElementById('siLab').value.trim();

  if (!id)      { showToast('No student selected.', 'error');     return; }
  if (!purpose) { showToast('Please select a purpose.', 'error'); return; }
  if (!lab)     { showToast('Please enter a lab.', 'error');      return; }

  fetch('sitin.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'sitIn', student_id: id, purpose, lab })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      closeModal('sitInModal');
      updateStats();
      showToast('Sit-in recorded successfully!', 'success');
    } else {
      showToast(data.message, 'error');
    }
  })
  .catch(() => showToast('Failed to record sit-in.', 'error'));
};

/* ══════════════════════════════════════════════════════
   STUDENTS TABLE
══════════════════════════════════════════════════════ */
function renderStudents() {
  const q       = (document.getElementById('studSearch')?.value || '').toLowerCase();
  const perPage = parseInt(document.getElementById('studEntries')?.value || 10);
  const filtered = students.filter(s =>
    s.id.toLowerCase().includes(q) ||
    (s.last_name + ' ' + s.first_name).toLowerCase().includes(q) ||
    s.course.toLowerCase().includes(q)
  );

  const body = document.getElementById('studBody');
  if (!body) return;

  if (filtered.length === 0) {
    body.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#888;padding:20px;">No data available</td></tr>';
  } else {
    body.innerHTML = filtered.slice(0, perPage).map(s => `
      <tr>
        <td>${s.id}</td>
        <td>${s.last_name}, ${s.first_name}</td>
        <td>${s.year_level}</td>
        <td>${s.course}</td>
        <td>${s.sessions}</td>
        <td style="display:flex;gap:6px;">
          <button class="btn-sm-blue" onclick="editStudent('${s.id}')">Edit</button>
          <button class="btn-sm-red"  onclick="deleteStudent('${s.id}')">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  const info = document.getElementById('studInfo');
  if (info) info.textContent = `Showing ${Math.min(filtered.length, perPage)} of ${filtered.length} entries`;
}

/* ══════════════════════════════════════════════════════
   SIT-IN TABLE
══════════════════════════════════════════════════════ */
function renderSitins() {
  const q       = (document.getElementById('sitSearch')?.value || '').toLowerCase();
  const perPage = parseInt(document.getElementById('sitEntries')?.value || 10);
  const filtered = sitins.filter(s =>
    s.student_id.toLowerCase().includes(q) ||
    s.student_name.toLowerCase().includes(q)
  );

  const body = document.getElementById('sitBody');
  if (!body) return;

  if (filtered.length === 0) {
    body.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#888;padding:20px;">No data available</td></tr>';
  } else {
    body.innerHTML = filtered.slice(0, perPage).map(s => `
      <tr>
        <td>${s.sit_id}</td>
        <td>${s.student_id}</td>
        <td>${s.student_name}</td>
        <td>${s.purpose}</td>
        <td>${s.lab}</td>
        <td>${s.session_num}</td>
        <td><span style="padding:3px 10px;border-radius:12px;font-size:0.75rem;font-weight:600;
          background:${s.status==='Active'?'#d4edda':'#f8d7da'};
          color:${s.status==='Active'?'#155724':'#721c24'};">${s.status}</span></td>
        <td><button class="btn-sm-red" onclick="endSitIn(${s.sit_id})">End</button></td>
      </tr>
    `).join('');
  }

  const info = document.getElementById('sitInfo');
  if (info) info.textContent = `Showing ${Math.min(filtered.length, perPage)} of ${filtered.length} entries`;
}

window.endSitIn = function(sitId) {
  fetch('sitin.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'endSitIn', sit_id: sitId })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      loadSitins();
      updateStats();
      showToast('Sit-in ended.', 'success');
    }
  })
  .catch(() => showToast('Failed to end sit-in.', 'error'));
};

/* ══════════════════════════════════════════════════════
   ADD / EDIT / DELETE STUDENT
══════════════════════════════════════════════════════ */
window.openAddStudentModal = function() {
  document.getElementById('studentModalTitle').textContent = 'Add Student';
  document.getElementById('editStudId').value = '';
  document.getElementById('sId').value        = '';
  document.getElementById('sLast').value      = '';
  document.getElementById('sFirst').value     = '';
  document.getElementById('sLevel').value     = '';
  document.getElementById('sCourse').value    = '';
  document.getElementById('sSessions').value  = '30';
  document.getElementById('sId').readOnly     = false;
  openModal('studentModal');
};

window.editStudent = function(id) {
  const s = students.find(x => x.id === id);
  if (!s) return;
  document.getElementById('studentModalTitle').textContent = 'Edit Student';
  document.getElementById('editStudId').value = s.id;
  document.getElementById('sId').value        = s.id;
  document.getElementById('sLast').value      = s.last_name;
  document.getElementById('sFirst').value     = s.first_name;
  document.getElementById('sLevel').value     = s.year_level;
  document.getElementById('sCourse').value    = s.course;
  document.getElementById('sSessions').value  = s.sessions;
  document.getElementById('sId').readOnly     = true;
  openModal('studentModal');
};

window.saveStudent = function() {
  const editId   = document.getElementById('editStudId').value;
  const id       = document.getElementById('sId').value.trim();
  const last     = document.getElementById('sLast').value.trim();
  const first    = document.getElementById('sFirst').value.trim();
  const level    = document.getElementById('sLevel').value;
  const course   = document.getElementById('sCourse').value;
  const sessions = parseInt(document.getElementById('sSessions').value);

  if (!id || !last || !first || !level || !course) {
    showToast('Please fill all fields.', 'error'); return;
  }

  fetch('students.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: editId ? 'edit' : 'add', id, last, first, level, course, sessions, editId })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showToast(data.message, 'success');
      closeModal('studentModal');
      loadStudents();
    } else {
      showToast(data.message, 'error');
    }
  })
  .catch(() => showToast('Failed to save student.', 'error'));
};

window.deleteStudent = function(id) {
  if (!confirm('Delete this student?')) return;
  fetch('students.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'delete', id })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showToast('Student deleted.', 'success');
      loadStudents();
    }
  })
  .catch(() => showToast('Failed to delete student.', 'error'));
};

window.resetAllSessions = function() {
  if (!confirm('Reset ALL student sessions to 30?')) return;
  fetch('students.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'resetSessions' })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showToast('All sessions reset to 30.', 'success');
      loadStudents();
    }
  })
  .catch(() => showToast('Failed to reset sessions.', 'error'));
};

/* ══════════════════════════════════════════════════════
   REPORTS CHART + TABLE + EXPORT
══════════════════════════════════════════════════════ */
let _reportData = [];

function renderReportsChart() {
  fetch('sitin.php?action=reports')
  .then(res => res.json())
  .then(data => {
    const purposes = data.reports || [];
    const total    = purposes.reduce((s, p) => s + parseInt(p.count), 0);
    const top      = purposes.length ? purposes[0].purpose : '—';

    const el = id => document.getElementById(id);
    if (el('repTotal'))      el('repTotal').textContent      = total;
    if (el('repTopPurpose')) el('repTopPurpose').textContent = top.length > 10 ? top.slice(0,10)+'…' : top;

    const ctx = document.getElementById('reportsChart');
    if (!ctx) return;
    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: purposes.map(p => p.purpose),
        datasets: [{
          label: 'Sit-in Count',
          data:  purposes.map(p => p.count),
          backgroundColor: ['#4e73df','#e74a3b','#f6c23e','#1cc88a','#36b9cc','#858796']
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales:  { y: { beginAtZero: true } }
      }
    });
  })
  .catch(() => {});

  fetch('students.php?action=stats')
  .then(res => res.json())
  .then(data => {
    const el = document.getElementById('repActive');
    if (el) el.textContent = data.current || 0;
  })
  .catch(() => {});

  fetch('sitin.php?action=getAll')
  .then(res => res.json())
  .then(data => {
    _reportData = data.sitins || [];
    const body  = document.getElementById('reportTableBody');
    if (!body) return;
    if (_reportData.length === 0) {
      body.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#888;padding:20px;">No records found.</td></tr>';
      return;
    }
    body.innerHTML = _reportData.map(s => `
      <tr>
        <td>${s.sit_id}</td>
        <td>${s.student_id}</td>
        <td>${s.student_name}</td>
        <td>${s.purpose}</td>
        <td>${s.lab}</td>
        <td>${s.date_in  || '—'}</td>
        <td>${s.date_out || '—'}</td>
        <td><span style="padding:3px 10px;border-radius:12px;font-size:0.75rem;font-weight:600;
          background:${s.status==='Active'?'#d4edda':'#f8d7da'};
          color:${s.status==='Active'?'#155724':'#721c24'};">${s.status}</span></td>
      </tr>
    `).join('');
  })
  .catch(() => {});
}

window.exportCSV = function() {
  if (!_reportData.length) { showToast('No records to export.', 'error'); return; }

  const headers = ['Sit ID','Student ID','Student Name','Purpose','Lab','Date In','Date Out','Status'];
  const rows    = _reportData.map(s => [
    s.sit_id, s.student_id, s.student_name,
    s.purpose, s.lab,
    s.date_in  || '',
    s.date_out || '',
    s.status
  ]);

  const csv  = [headers, ...rows]
    .map(row => row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `sitin_records_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported successfully!', 'success');
};

window.exportPDF = function() {
  if (!_reportData.length) { showToast('No records to export.', 'error'); return; }

  const totalDone      = _reportData.filter(r => r.status === 'Done').length;
  const uniqueLabs     = new Set(_reportData.map(r => r.lab)).size;
  const uniqueStudents = new Set(_reportData.map(r => r.student_id)).size;

  const rows = _reportData.map((r, idx) => {
    const dateIn     = r.date_in  ? new Date(r.date_in)  : null;
    const dateOut    = r.date_out ? new Date(r.date_out) : null;
    const loginTime  = dateIn  ? dateIn.toLocaleTimeString('en-US',  { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }) : '—';
    const logoutTime = dateOut ? dateOut.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }) : '—';
    const dateOnly   = dateIn  ? dateIn.toLocaleDateString('en-CA') : '—';
    const rowBg      = idx % 2 === 0 ? '#ffffff' : '#faf8ff';
    return `
    <tr style="background:${rowBg};">
      <td style="padding:10px 14px;font-weight:700;color:#2d1b69;font-size:11px;">${r.student_id}</td>
      <td style="padding:10px 14px;font-weight:600;color:#1e1240;font-size:11px;">${r.student_name}</td>
      <td style="padding:10px 14px;color:#8272b0;font-style:italic;font-size:10.5px;">${r.purpose}</td>
      <td style="padding:10px 14px;font-weight:700;color:#4a2a9e;text-align:center;font-size:11px;">${r.lab}</td>
      <td style="padding:10px 14px;color:#4a3880;font-size:10.5px;">${loginTime}</td>
      <td style="padding:10px 14px;color:#4a3880;font-size:10.5px;">${logoutTime}</td>
      <td style="padding:10px 14px;color:#6a5a9a;font-size:10.5px;white-space:nowrap;">${dateOnly}</td>
    </tr>`;
  }).join('');

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' });

  const win = window.open('', '_blank');
  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>CCS Sit-in Report — College of Computer Studies</title>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: #e8e0ff;
      font-family: 'DM Sans', Arial, sans-serif;
      color: #1e1240;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      min-height: 100vh;
      padding: 40px 20px;
    }

    .wrap { display: flex; flex-direction: column; align-items: center; width: 100%; gap: 20px; }

    /* ── Print Button Bar ── */
    .print-bar {
      display: flex; gap: 12px;
    }
    .btn-print {
      background: linear-gradient(135deg, #7c4fd4, #4a2a9e);
      color: #fff; border: none; padding: 12px 32px;
      font-family: 'DM Sans', Arial, sans-serif; font-size: 13px;
      font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
      border-radius: 30px; cursor: pointer;
      box-shadow: 0 4px 20px rgba(124,79,212,0.45);
      transition: all 0.2s;
    }
    .btn-print:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(124,79,212,0.55); }

    /* ── A4 Page ── */
    .page {
      background: #ffffff;
      width: 210mm;
      min-height: 297mm;
      box-shadow: 0 12px 50px rgba(45,27,105,0.28);
      border-radius: 4px;
      position: relative;
      overflow: hidden;
    }

    /* Gold top accent bar */
    .page::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 5px;
      background: linear-gradient(90deg, #c8920a 0%, #f5c842 50%, #c8920a 100%);
    }

    /* ── Header ── */
    .header {
      background: linear-gradient(135deg, #2d1b69 0%, #4a2a9e 55%, #7c4fd4 100%);
      padding: 26px 38px 22px;
      display: flex;
      align-items: center;
      gap: 20px;
      position: relative;
      overflow: hidden;
      margin-top: 5px;
    }
    /* Decorative gold orb */
    .header::before {
      content: '';
      position: absolute;
      top: -60px; right: -60px;
      width: 220px; height: 220px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(200,146,10,0.18) 0%, transparent 70%);
    }
    .header::after {
      content: '';
      position: absolute;
      bottom: -30px; left: 30%;
      width: 160px; height: 160px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(200,146,10,0.08) 0%, transparent 70%);
    }

    /* Seal / badge */
    .seal {
      width: 82px; height: 82px; flex-shrink: 0;
      background: #ffffff;
      border-radius: 50%;
      border: 3px solid #f5c842;
      display: flex; align-items: center; justify-content: center;
      overflow: hidden;
      box-shadow: 0 4px 18px rgba(0,0,0,0.3), 0 0 0 4px rgba(245,200,66,0.25);
      position: relative; z-index: 1;
      padding: 10px;
    }

    .htext { position: relative; z-index: 1; }
    .htext .university {
      font-family: 'Playfair Display', serif;
      font-size: 18px; font-weight: 700;
      color: #fff; letter-spacing: 0.5px; line-height: 1.25;
    }
    .htext .gold-line {
      width: 48px; height: 2px;
      background: linear-gradient(90deg, #f5c842, #c8920a);
      margin: 8px 0; border-radius: 2px;
    }
    .htext .college {
      font-family: 'DM Sans', serif;
      font-size: 12px; font-weight: 500;
      color: #f5c842; letter-spacing: 0.3px;
    }

    /* ── Title Band ── */
    .title-band {
      background: #faf8ff;
      border-bottom: 2px solid #e0d8ff;
      padding: 14px 38px;
      display: flex; align-items: center; justify-content: space-between;
    }
    .report-title {
      font-family: 'Playfair Display', serif;
      font-size: 16px; font-weight: 700;
      color: #2d1b69; letter-spacing: 1px;
    }
    .report-subtitle {
      font-size: 10px; color: #8272b0; font-weight: 500; margin-top: 2px;
    }
    .meta { font-size: 10px; color: #8272b0; text-align: right; line-height: 1.8; }
    .meta strong { color: #4a2a9e; font-weight: 700; }

    /* ── Content ── */
    .content { padding: 26px 38px 38px; }

    .section-label {
      font-size: 9px; font-weight: 700;
      letter-spacing: 3px; text-transform: uppercase;
      color: #c8920a;
      margin-bottom: 12px;
      display: flex; align-items: center; gap: 10px;
    }
    .section-label::after {
      content: ''; flex: 1; height: 1px;
      background: linear-gradient(90deg, #e0d8ff, transparent);
    }

    /* ── Table ── */
    .table-wrapper {
      border-radius: 12px; overflow: hidden;
      border: 1px solid #e0d8ff;
      box-shadow: 0 4px 20px rgba(124,79,212,0.1);
    }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    thead { background: linear-gradient(135deg, #2d1b69 0%, #4a2a9e 100%); }
    thead th {
      padding: 12px 13px; text-align: left;
      font-size: 8.5px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase;
      color: #e0d8ff; white-space: nowrap;
    }
    thead th:first-child { padding-left: 18px; }
    thead th:last-child  { padding-right: 18px; text-align: center; }

    /* Gold accent on header bottom */
    thead tr { border-bottom: 2px solid #c8920a; }

    tbody tr { border-bottom: 1px solid #ede8fc; }
    tbody tr:last-child { border-bottom: none; }
    tbody tr:nth-child(odd)  { background: #ffffff; }
    tbody tr:nth-child(even) { background: #faf8ff; }
    tbody tr:hover { background: #f0ebff; }
    tbody td { padding: 10px 13px; vertical-align: middle; color: #1e1240; }

    /* ── Summary Cards ── */
    .summary-row { display: flex; gap: 14px; margin-top: 26px; }
    .summary-card {
      flex: 1;
      background: linear-gradient(135deg, #faf8ff, #f0ebff);
      border: 1px solid #d6ccf8;
      border-top: 3px solid #7c4fd4;
      border-radius: 12px;
      padding: 16px 14px;
      display: flex; flex-direction: column; align-items: center;
      box-shadow: 0 4px 14px rgba(124,79,212,0.1);
    }
    .summary-card .val {
      font-size: 30px; font-weight: 800;
      color: #4a2a9e; line-height: 1;
      font-family: 'Playfair Display', serif;
    }
    .summary-card .lbl {
      font-size: 8px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase;
      color: #8272b0; margin-top: 5px;
    }

    /* ── Footer ── */
    .footer {
      margin-top: 36px; padding-top: 16px;
      border-top: 1px solid #e0d8ff;
      display: flex; justify-content: space-between; align-items: flex-end;
    }
    .footer-note { font-size: 8.5px; color: #8272b0; font-style: italic; line-height: 1.6; }
    .footer-brand {
      font-size: 8px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase;
      color: #c8920a; margin-top: 4px;
    }
    .sig-line { width: 140px; height: 1px; background: #4a3880; margin-bottom: 5px; }
    .sig-lbl { font-size: 8px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #8272b0; }

    @media print {
      body { background: none; padding: 0; display: block; }
      .page { box-shadow: none; width: 100%; border-radius: 0; }
      .print-bar { display: none; }
      .page::before { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .header, thead, .summary-card, .table-wrapper { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
<div class="wrap">

  <div class="print-bar">
    <button class="btn-print" onclick="window.print()">🖨 Save as PDF / Print</button>
  </div>

  <div class="page">

    <!-- Header -->
    <div class="header">
      <div class="seal"><img src="data:image/png;base64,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" style="width:100%;height:auto;object-fit:contain;display:block;" alt="UC Logo"/></div>
      <div class="htext">
        <div class="university">University of Cebu — Main Campus</div>
        <div class="gold-line"></div>
        <div class="college">College of Computer Studies · System Monitoring Reports</div>
      </div>
    </div>

    <!-- Title Band -->
    <div class="title-band">
      <div>
        <div class="report-title">College Of Computer Studies Reports</div>
        <div class="report-subtitle">Sit-in Session Records · Official Document</div>
      </div>
      <div class="meta">
        <div>${dateStr} &nbsp;·&nbsp; ${timeStr}</div>
        <div>Total Records: <strong>${_reportData.length}</strong></div>
      </div>
    </div>

    <!-- Content -->
    <div class="content">

      <div class="section-label">✦ Session Records</div>

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID Number</th>
              <th>Name</th>
              <th>Purpose</th>
              <th>Laboratory</th>
              <th>Login</th>
              <th>Logout</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            ${_reportData.map(r => {
              const dateIn  = r.date_in  ? new Date(r.date_in)  : null;
              const dateOut = r.date_out ? new Date(r.date_out) : null;
              const loginTime  = dateIn  ? dateIn.toLocaleTimeString('en-US',  { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }) : '—';
              const logoutTime = dateOut ? dateOut.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }) : '—';
              const dateLabel  = dateIn  ? dateIn.toLocaleDateString('en-CA') : '—';
              return `<tr>
                <td style="padding-left:18px;font-weight:700;color:#2d1b69;">${r.student_id}</td>
                <td style="font-weight:600;color:#1e1240;">${r.student_name}</td>
                <td style="color:#8272b0;font-style:italic;">${r.purpose}</td>
                <td style="font-weight:700;color:#4a2a9e;text-align:center;">${r.lab}</td>
                <td style="font-size:10.5px;color:#4a3880;font-weight:500;">${loginTime}</td>
                <td style="font-size:10.5px;color:#4a3880;font-weight:500;">${logoutTime}</td>
                <td style="font-size:10.5px;color:#4a3880;">${dateLabel}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>

      <!-- Summary Cards -->
      <div class="summary-row">
        <div class="summary-card">
          <div class="val">${_reportData.length}</div>
          <div class="lbl">Total Sessions</div>
        </div>
        <div class="summary-card">
          <div class="val">${totalDone}</div>
          <div class="lbl">Completed</div>
        </div>
        <div class="summary-card">
          <div class="val">${uniqueLabs}</div>
          <div class="lbl">Labs Used</div>
        </div>
        <div class="summary-card">
          <div class="val">${uniqueStudents}</div>
          <div class="lbl">Unique Students</div>
        </div>
      </div>

      <!-- Footer -->
      <div class="footer">
        <div>
          <div class="footer-note">
            This document is system-generated and is valid without a manual signature.<br>
            Printed on ${dateStr} at ${timeStr}
          </div>
          <div class="footer-brand">✦ CCS Sit-in Monitoring System © ${now.getFullYear()}</div>
        </div>
        <div style="text-align:center;">
          <div class="sig-line"></div>
          <div class="sig-lbl">Lab Administrator</div>
        </div>
      </div>

    </div>
  </div>
</div>
</body></html>`);
  win.document.close();
  showToast('PDF preview opened in new tab!', 'success');
};

window.printReport = function() {
  if (!_reportData.length) { showToast('No records to print.', 'error'); return; }
  window.print();
};

/* ══════════════════════════════════════════════════════
   FEEDBACK (Admin view)
══════════════════════════════════════════════════════ */
function loadFeedback() {
  fetch('feedback.php?action=getAll')
  .then(res => res.json())
  .then(data => {
    const el   = document.getElementById('feedbackList');
    if (!el) return;
    const list = data.feedback || [];
    if (list.length === 0) {
      el.innerHTML = '<p style="color:#888;font-size:0.88rem;">No feedback submitted yet.</p>';
      return;
    }
    el.innerHTML = list.map(f => `
      <div style="border:1px solid #e8e0ff;border-radius:10px;padding:12px 16px;margin-bottom:10px;background:#faf8ff;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="color:#2d1b69;">${f.first_name} ${f.last_name}</strong>
          <span style="color:#d4a017;font-size:1rem;">${'★'.repeat(f.rating)}${'☆'.repeat(5-f.rating)}</span>
        </div>
        <div style="font-size:0.78rem;color:#8272b0;margin-bottom:6px;">${f.course} | Session #${f.sit_id} | ${f.submitted_at}</div>
        <div style="font-size:0.86rem;color:#4a3880;">${f.comment}</div>
      </div>
    `).join('');
  })
  .catch(() => {});
}

/* ══════════════════════════════════════════════════════
   ADMIN RESERVATIONS — Load, Filter, Approve, Reject
══════════════════════════════════════════════════════ */
let _allAdminReservations = [];
let _resFilter  = 'All';
let _resSearch  = '';

/* ── Load all reservations from server ── */
function loadAdminReservations() {
  const body = document.getElementById('adminResBody');
  if (body) body.innerHTML = '<tr><td colspan="11" style="text-align:center;color:#888;padding:32px;font-size:0.88rem;">⏳ Loading reservations...</td></tr>';

  fetch('reservation.php?action=getAll')
  .then(res => res.json())
  .then(data => {
    _allAdminReservations = data.reservations || [];
    updateResSummary();
    renderAdminReservations();
  })
  .catch(() => {
    if (body) body.innerHTML = '<tr><td colspan="11" style="text-align:center;color:#e74c3c;padding:32px;">❌ Failed to load reservations. Check connection.</td></tr>';
  });
}

/* ── Update stat counters at top ── */
function updateResSummary() {
  const pending  = _allAdminReservations.filter(r => r.status === 'Pending').length;
  const approved = _allAdminReservations.filter(r => r.status === 'Approved').length;
  const rejected = _allAdminReservations.filter(r => r.status === 'Rejected').length;
  const total    = _allAdminReservations.length;
  const el = id => document.getElementById(id);
  if (el('resSumPending'))  el('resSumPending').textContent  = pending;
  if (el('resSumApproved')) el('resSumApproved').textContent = approved;
  if (el('resSumRejected')) el('resSumRejected').textContent = rejected;
  if (el('resCount'))       el('resCount').textContent       = `${total} reservation${total !== 1 ? 's' : ''}`;
}

/* ── Get filtered + searched list ── */
function _getFilteredReservations() {
  let list = _resFilter === 'All'
    ? _allAdminReservations
    : _allAdminReservations.filter(r => r.status === _resFilter);

  if (_resSearch.trim()) {
    const q = _resSearch.trim().toLowerCase();
    list = list.filter(r =>
      (r.student_id   || '').toLowerCase().includes(q) ||
      (r.student_name || '').toLowerCase().includes(q) ||
      (r.lab          || '').toLowerCase().includes(q) ||
      (r.purpose      || '').toLowerCase().includes(q) ||
      (r.pc_number    || '').toString().includes(q)
    );
  }
  return list;
}

/* ── Render table rows ── */
function renderAdminReservations() {
  const body = document.getElementById('adminResBody');
  if (!body) return;

  const list = _getFilteredReservations();

  // Update footer
  const footer = document.getElementById('resTableFooter');
  if (footer) footer.textContent = `Showing ${list.length} of ${_allAdminReservations.length} reservation${_allAdminReservations.length !== 1 ? 's' : ''}`;

  if (list.length === 0) {
    body.innerHTML = `<tr><td colspan="11" style="text-align:center;padding:48px 20px;">
      <div style="font-size:2.5rem;margin-bottom:10px;">📭</div>
      <div style="font-size:0.9rem;color:#8272b0;font-weight:600;">No ${_resFilter !== 'All' ? _resFilter.toLowerCase() + ' ' : ''}reservations found${_resSearch ? ' for "' + _resSearch + '"' : ''}.</div>
    </td></tr>`;
    return;
  }

  body.innerHTML = list.map((r, i) => {
    const statusColor  = r.status === 'Approved' ? '#1a7a4a' : r.status === 'Rejected' ? '#b91c1c' : '#b7791f';
    const statusBg     = r.status === 'Approved' ? '#e8f8f1' : r.status === 'Rejected' ? '#fdecea' : '#fff8e1';
    const statusBorder = r.status === 'Approved' ? '#6fcf97' : r.status === 'Rejected' ? '#f87171' : '#f6d860';
    const statusIcon   = r.status === 'Approved' ? '✅'      : r.status === 'Rejected' ? '❌'      : '⏳';
    const rowBg        = i % 2 === 0 ? '#fff' : '#faf8ff';

    // PC# badge
    const pcBadge = r.pc_number
      ? `<span style="display:inline-flex;align-items:center;gap:4px;background:linear-gradient(135deg,#ede8fc,#f5f0ff);
             color:#6c3fc7;padding:4px 10px;border-radius:8px;font-size:0.78rem;font-weight:700;
             border:1px solid #d6ccf8;">🖥️ PC&nbsp;${r.pc_number}</span>`
      : `<span style="color:#ccc;font-size:0.8rem;">—</span>`;

    // Lab badge
    const labBadge = `<span style="background:#f0ebff;color:#4a2a9e;padding:4px 10px;
        border-radius:8px;font-size:0.78rem;font-weight:700;border:1px solid #d6ccf8;">${r.lab || '—'}</span>`;

    // Action buttons
    const actionBtns = r.status === 'Pending'
      ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button onclick="approveReservation(${r.id})"
            style="padding:6px 14px;background:linear-gradient(135deg,#1a7a4a,#27ae60);
                   color:#fff;border:none;border-radius:8px;font-size:0.76rem;
                   font-family:'DM Sans',sans-serif;font-weight:700;cursor:pointer;
                   box-shadow:0 2px 8px rgba(26,122,74,0.25);transition:all 0.2s;white-space:nowrap;"
            onmouseover="this.style.transform='translateY(-1px)';this.style.boxShadow='0 4px 14px rgba(26,122,74,0.4)';"
            onmouseout="this.style.transform='';this.style.boxShadow='0 2px 8px rgba(26,122,74,0.25)';">✅ Approve</button>
          <button onclick="rejectReservation(${r.id})"
            style="padding:6px 14px;background:linear-gradient(135deg,#b91c1c,#e74c3c);
                   color:#fff;border:none;border-radius:8px;font-size:0.76rem;
                   font-family:'DM Sans',sans-serif;font-weight:700;cursor:pointer;
                   box-shadow:0 2px 8px rgba(185,28,28,0.25);transition:all 0.2s;white-space:nowrap;"
            onmouseover="this.style.transform='translateY(-1px)';this.style.boxShadow='0 4px 14px rgba(185,28,28,0.4)';"
            onmouseout="this.style.transform='';this.style.boxShadow='0 2px 8px rgba(185,28,28,0.25)';">❌ Reject</button>
        </div>`
      : `<span style="font-size:0.78rem;color:#c0b8d8;font-style:italic;">No action</span>`;

    return `<tr style="background:${rowBg};border-bottom:1px solid #f0ebff;transition:background 0.15s;"
                onmouseover="this.style.background='#f0ebff80'" onmouseout="this.style.background='${rowBg}'">
      <td style="padding:12px 14px;color:#a090c8;font-size:0.75rem;font-weight:600;">${i + 1}</td>
      <td style="padding:12px 14px;">
        <span style="font-weight:800;color:#2d1b69;font-size:0.85rem;">${r.student_id || '—'}</span>
      </td>
      <td style="padding:12px 14px;font-size:0.84rem;color:#3a2870;font-weight:600;white-space:nowrap;">
        ${r.student_name || '—'}
      </td>
      <td style="padding:12px 14px;">${labBadge}</td>
      <td style="padding:12px 14px;">${pcBadge}</td>
      <td style="padding:12px 14px;font-size:0.82rem;color:#4a3880;">${r.purpose || '—'}</td>
      <td style="padding:12px 14px;font-size:0.82rem;color:#6a5a9a;white-space:nowrap;">📆 ${r.date || '—'}</td>
      <td style="padding:12px 14px;font-size:0.82rem;color:#6a5a9a;white-space:nowrap;">⏰ ${formatTimeAdmin(r.time)}</td>
      <td style="padding:12px 14px;font-size:0.78rem;color:#9a8bd6;max-width:130px;
                 overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${r.notes || ''}">
        ${r.notes || '<span style="color:#ddd;">—</span>'}
      </td>
      <td style="padding:12px 14px;">
        <span style="padding:5px 12px;border-radius:20px;font-size:0.76rem;font-weight:700;white-space:nowrap;
                     background:${statusBg};color:${statusColor};border:1px solid ${statusBorder};">
          ${statusIcon} ${r.status}
        </span>
      </td>
      <td style="padding:12px 14px;">${actionBtns}</td>
    </tr>`;
  }).join('');
}

/* ── Filter by status tab ── */
window.filterReservations = function(filter) {
  _resFilter = filter;
  ['All','Pending','Approved','Rejected'].forEach(f => {
    const btn = document.getElementById('rf' + f);
    if (!btn) return;
    const active = filter === f;
    btn.style.background  = active ? 'linear-gradient(135deg,#2d1b69,#4a2a9e)' : '#f0ebff';
    btn.style.color       = active ? '#fff'    : '#6c3fc7';
    btn.style.borderColor = active ? '#2d1b69' : '#d6ccf8';
    btn.style.fontWeight  = '700';
  });
  renderAdminReservations();
};

/* ── Live search ── */
window.filterReservationsBySearch = function() {
  const inp = document.getElementById('resSearchInput');
  _resSearch = inp ? inp.value : '';
  renderAdminReservations();
};

/* ── Approve ── */
window.approveReservation = function(id) {
  if (!confirm('Approve this reservation?')) return;
  fetch('reservation.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'approve', id })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showToast('✅ Reservation approved!', 'success');
      // Optimistic update in local array
      const r = _allAdminReservations.find(x => x.id == id);
      if (r) r.status = 'Approved';
      updateResSummary();
      renderAdminReservations();
    } else {
      showToast(data.message || 'Failed to approve.', 'error');
    }
  })
  .catch(() => showToast('Connection error.', 'error'));
};

/* ── Reject ── */
window.rejectReservation = function(id) {
  if (!confirm('Reject this reservation?')) return;
  fetch('reservation.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'reject', id })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showToast('❌ Reservation rejected.', 'success');
      const r = _allAdminReservations.find(x => x.id == id);
      if (r) r.status = 'Rejected';
      updateResSummary();
      renderAdminReservations();
    } else {
      showToast(data.message || 'Failed to reject.', 'error');
    }
  })
  .catch(() => showToast('Connection error.', 'error'));
};

function formatTimeAdmin(timeStr) {
  if (!timeStr) return '—';
  try {
    const [h, m] = timeStr.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hr     = h % 12 || 12;
    return `${hr}:${String(m).padStart(2,'0')} ${period}`;
  } catch { return timeStr; }
}

/* ══════════════════════════════════════════════════════
   STUDENT TABS
══════════════════════════════════════════════════════ */
window.showStudentTab = function(tabId) {
  document.querySelectorAll('#studentPage .admin-tab').forEach(t => t.style.display = 'none');
  document.getElementById(tabId).style.display = 'block';

  document.querySelectorAll('#studentPage .admin-link').forEach(l => l.classList.remove('active-tab'));
  const navLink = document.getElementById('sNav-' + tabId);
  if (navLink) navLink.classList.add('active-tab');

  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) return;

  if (tabId === 'tabHistory') {
    loadStudentHistory();
    loadMyFeedback();
  }

  // feedback is now inline in tabHistory panel
  if (tabId === 'tabReservation') {
    const resIdEl     = document.getElementById('resStudentId');
    const resNameEl   = document.getElementById('resStudentName');
    const resSessEl   = document.getElementById('resSessions');
    const resCourseEl = document.getElementById('resCourseYear');
    const resDateEl   = document.getElementById('resDate');
    if (resIdEl)     resIdEl.value         = student.id;
    if (resNameEl)   resNameEl.value       = student.last + ', ' + student.first;
    if (resSessEl)   resSessEl.textContent = student.sessions ?? '—';
    if (resCourseEl) resCourseEl.value     = (student.course || '') + ' — Year ' + (student.level || '');
    if (resDateEl && !resDateEl.value) {
      const today = new Date();
      resDateEl.value = today.toISOString().split('T')[0];
    }

    // Populate visible banner elements
    const bannerName   = document.getElementById('resBannerName');
    const bannerId     = document.getElementById('resBannerId');
    const bannerCourse = document.getElementById('resBannerCourse');
    const bannerEmail  = document.getElementById('resBannerEmail');
    const bannerLevel  = document.getElementById('resBannerLevel');
    if (bannerName)   bannerName.textContent   = (student.last || '—') + ', ' + (student.first || '');
    if (bannerId)     bannerId.textContent     = student.id    || '—';
    if (bannerCourse) bannerCourse.textContent = student.course || '—';
    if (bannerEmail)  bannerEmail.textContent  = student.email  || '—';
    if (bannerLevel)  bannerLevel.textContent  = 'Year ' + (student.level || '—');

    loadMyReservations();
  }

  if (tabId === 'tabNotifications') {
    renderNotifications();
  }

  if (tabId === 'tabLeaderboard') {
    loadLeaderboard('points');
  }

  if (tabId === 'tabEditProfile') {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || '—'; };
    set('summaryId',      student.id);
    set('summaryName',    student.first + ' ' + student.last);
    set('summaryCourse',  student.course);
    set('summaryLevel',   student.level);
    const sessEl = document.getElementById('summarySessions');
    if (sessEl) sessEl.textContent = student.sessions ?? '—';

    loadProfilePic(student.id);

    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    setVal('epId',        student.id);
    setVal('epFirst',     student.first);
    setVal('epLast',      student.last);
    setVal('epMiddle',    student.middle || '');
    setVal('epLevel',     student.level);
    setVal('editEmail',   student.email);
    setVal('editAddress', student.address);

    const courseEl = document.getElementById('epCourse');
    if (courseEl && student.course) {
      const match = Array.from(courseEl.options)
        .find(o => o.value === student.course || o.text === student.course);
      courseEl.value = match ? match.value : '';
    }

    setVal('editPassword',        '');
    setVal('editPasswordConfirm', '');

    const msg = document.getElementById('profileUpdateMsg');
    if (msg) msg.style.display = 'none';
  }
};

/* ══════════════════════════════════════════════════════
   STUDENT DASHBOARD
══════════════════════════════════════════════════════ */
function loadStudentDashboard() {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) return;

  document.getElementById('stuId').textContent        = student.id;
  document.getElementById('stuLevel').textContent     = student.level;
  document.getElementById('stuSessions').textContent  = student.sessions;
  document.getElementById('stuEmail').textContent     = student.email   || 'N/A';
  document.getElementById('stuAddress').textContent   = student.address || 'N/A';
  document.getElementById('profileName').textContent  = student.last + ', ' + student.first;
  document.getElementById('profileCourse').textContent = student.course;

  loadProfilePic(student.id);

  document.getElementById('editEmail').value   = student.email   || '';
  document.getElementById('editAddress').value = student.address || '';

  if (document.getElementById('epId'))     document.getElementById('epId').value     = student.id     || '';
  if (document.getElementById('epFirst'))  document.getElementById('epFirst').value  = student.first  || '';
  if (document.getElementById('epLast'))   document.getElementById('epLast').value   = student.last   || '';
  if (document.getElementById('epMiddle')) document.getElementById('epMiddle').value = student.middle || '';
  if (document.getElementById('epLevel'))  document.getElementById('epLevel').value  = student.level  || '';

  const courseEl = document.getElementById('epCourse');
  if (courseEl) {
    const match = Array.from(courseEl.options)
      .find(o => o.value === student.course || o.text === student.course);
    courseEl.value = match ? match.value : '';
  }

  fetch('announcements.php?action=getAll')
  .then(res => res.json())
  .then(data => {
    const c    = document.getElementById('studentAnnContainer');
    const list = data.announcements || [];
    if (!c) return;
    if (list.length === 0) {
      c.innerHTML = '<p style="color:#888;font-size:0.85rem;">No announcements yet.</p>';
      return;
    }
    c.innerHTML = list.map(a => `
      <div class="ann-item">
        <div class="ann-meta">${a.posted_by} | ${a.posted_at}</div>
        <div class="ann-text">${a.message}</div>
      </div>
    `).join('');
  });

  renderNotifications();

  if (!window._pollInterval) {
    window._pollInterval = setInterval(pollReservationStatus, 30000);
  }
}

/* ══════════════════════════════════════════════════════
   SAVE PROFILE
══════════════════════════════════════════════════════ */
window.saveProfile = function() {
  const student  = JSON.parse(localStorage.getItem('loggedStudent'));
  const email    = document.getElementById('editEmail').value.trim();
  const address  = document.getElementById('editAddress').value.trim();
  const password = document.getElementById('editPassword').value;
  const confirm  = document.getElementById('editPasswordConfirm').value;
  const first    = document.getElementById('epFirst')  ? document.getElementById('epFirst').value.trim()  : student.first;
  const last     = document.getElementById('epLast')   ? document.getElementById('epLast').value.trim()   : student.last;
  const middle   = document.getElementById('epMiddle') ? document.getElementById('epMiddle').value.trim() : student.middle || '';
  const course   = document.getElementById('epCourse') ? document.getElementById('epCourse').value        : student.course;
  const level    = document.getElementById('epLevel')  ? document.getElementById('epLevel').value         : student.level;

  if (!first || !last) { showToast('First and Last name are required!', 'error'); return; }
  if (!email)          { showToast('Email is required!', 'error'); return; }
  if (password && password !== confirm) { showToast('Passwords do not match!', 'error'); return; }

  fetch('update_profile.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: student.id, email, address, password, first, last, middle, course, level })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      student.email   = email;
      student.address = address;
      student.first   = first;
      student.last    = last;
      student.middle  = middle;
      student.course  = course;
      student.level   = level;
      localStorage.setItem('loggedStudent', JSON.stringify(student));

      document.getElementById('stuEmail').textContent     = email   || 'N/A';
      document.getElementById('stuAddress').textContent   = address || 'N/A';
      document.getElementById('profileName').textContent  = last + ', ' + first;
      document.getElementById('profileCourse').textContent = course;
      document.getElementById('stuLevel').textContent     = level;

      if (document.getElementById('summaryName'))   document.getElementById('summaryName').textContent   = first + ' ' + last;
      if (document.getElementById('summaryCourse')) document.getElementById('summaryCourse').textContent = course;
      if (document.getElementById('summaryLevel'))  document.getElementById('summaryLevel').textContent  = level;

      const msg = document.getElementById('profileUpdateMsg');
      if (msg) { msg.style.display = 'block'; setTimeout(() => msg.style.display = 'none', 3000); }

      showToast('Profile saved successfully!', 'success');
      document.getElementById('editPassword').value        = '';
      document.getElementById('editPasswordConfirm').value = '';
    } else {
      showToast(data.message, 'error');
    }
  })
  .catch(() => showToast('Failed to save profile.', 'error'));
};

/* ══════════════════════════════════════════════════════
   UPLOAD PROFILE PICTURE
══════════════════════════════════════════════════════ */
window.uploadProfilePic = function(input) {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student || !input.files[0]) return;

  const nameEl = document.getElementById('editPicName');
  if (nameEl) nameEl.textContent = input.files[0].name;

  const formData = new FormData();
  formData.append('profile_pic', input.files[0]);
  formData.append('student_id', student.id);

  showToast('Uploading photo...', 'success');

  fetch('upload_pic.php', { method: 'POST', body: formData })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      const url = 'uploads/' + data.filename + '?t=' + Date.now();
      document.querySelectorAll('#profilePicDisplay, #editPicDisplay').forEach(p => {
        p.src = url;
        p.style.cssText = 'width:110px;height:110px;min-width:110px;min-height:110px;max-width:110px;max-height:110px;border-radius:50%;object-fit:cover;display:block;';
      });
      showToast('Profile picture updated!', 'success');
    } else {
      showToast(data.message || 'Upload failed.', 'error');
    }
  })
  .catch(() => showToast('Upload failed.', 'error'));
};

/* ══════════════════════════════════════════════════════
   LOAD PROFILE PICTURE
══════════════════════════════════════════════════════ */
function loadProfilePic(studentId) {
  const defaultSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%23e8e0ff'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%239b6fe8'/%3E%3Cellipse cx='50' cy='85' rx='28' ry='20' fill='%239b6fe8'/%3E%3C/svg%3E";
  const exts = ['jpg','jpeg','png','gif','webp'];

  function lockSize(el) {
    el.style.cssText = 'width:110px;height:110px;min-width:110px;min-height:110px;max-width:110px;max-height:110px;border-radius:50%;object-fit:cover;display:block;';
  }

  let loaded  = false;
  let checked = 0;

  exts.forEach(ext => {
    const img    = new Image();
    img.onload   = function() {
      if (!loaded) {
        loaded = true;
        document.querySelectorAll('#profilePicDisplay, #editPicDisplay').forEach(p => {
          p.src = this.src; lockSize(p);
        });
      }
    };
    img.onerror  = function() {
      checked++;
      if (checked === exts.length && !loaded) {
        document.querySelectorAll('#profilePicDisplay, #editPicDisplay').forEach(p => {
          p.src = defaultSvg; lockSize(p);
        });
      }
    };
    img.src = 'uploads/profile_' + studentId + '.' + ext + '?t=' + Date.now();
  });
}

/* ══════════════════════════════════════════════════════
   STUDENT HISTORY + FEEDBACK
══════════════════════════════════════════════════════ */
window._historyData = [];

window.loadStudentHistory = function() {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) return;

  // Populate history student summary bar
  const hName = document.getElementById('histBannerName');
  const hMeta = document.getElementById('histBannerMeta');
  const hSess = document.getElementById('histBannerSessions');
  if (hName) hName.textContent = (student.last || '—') + ', ' + (student.first || '');
  if (hMeta) hMeta.textContent = (student.course || '—') + '  ·  Year ' + (student.level || '—') + '  ·  ID: ' + (student.id || '—') + '  ·  ' + (student.email || '—');
  if (hSess) hSess.textContent = student.sessions ?? '—';

  fetch(`sitin.php?action=getByStudent&id=${student.id}`)
  .then(res => res.json())
  .then(data => {
    window._historyData = data.sitins || [];
    const hTotal = document.getElementById('histBannerTotal');
    if (hTotal) hTotal.textContent = window._historyData.length;
    renderHistoryTable();
  })
  .catch(() => {});
};

window.renderHistoryTable = function() {
  const body    = document.getElementById('historyBody');
  const info    = document.getElementById('histInfo');
  const perPage = parseInt(document.getElementById('histEntries')?.value || 10);
  const q       = (document.getElementById('histSearch')?.value || '').toLowerCase();
  if (!body) return;

  let list = window._historyData.filter(s =>
    s.purpose?.toLowerCase().includes(q) ||
    s.lab?.toLowerCase().includes(q) ||
    s.status?.toLowerCase().includes(q)
  );

  if (info) info.textContent = `Showing ${Math.min(perPage, list.length)} of ${list.length} entries`;
  list = list.slice(0, perPage);

  if (list.length === 0) {
    body.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#888;padding:20px;">No sit-in history yet.</td></tr>';
    return;
  }

  body.innerHTML = list.map(s => {
    const isDone = s.status === 'Done';
    const hasFb  = s.has_feedback == 1;
    let fbCell   = '';
    if (!isDone)     fbCell = '<span style="color:#aaa;font-size:0.78rem;">Active</span>';
    else if (hasFb)  fbCell = '<span style="color:#6c3fc7;font-size:0.78rem;font-weight:600;">✅ Submitted</span>';
    else             fbCell = `<button onclick="selectSessionForFeedback(${s.sit_id})"
      style="padding:4px 12px;background:linear-gradient(135deg,#7c4fd4,#4a2a9e);color:#fff;border:none;border-radius:8px;
             font-size:0.78rem;cursor:pointer;font-family:'DM Sans',sans-serif;font-weight:600;
             box-shadow:0 2px 8px rgba(124,79,212,0.3);transition:all 0.2s;"
      onmouseover="this.style.transform='translateY(-1px)'"
      onmouseout="this.style.transform='translateY(0)'">
      💬 Select</button>`;

    return `<tr>
      <td>${s.sit_id}</td>
      <td>${s.purpose}</td>
      <td>${s.lab}</td>
      <td>${s.date_in  || '—'}</td>
      <td>${s.date_out || '—'}</td>
      <td><span style="padding:3px 10px;border-radius:12px;font-size:0.75rem;font-weight:600;
        background:${isDone?'#f8d7da':'#d4edda'};
        color:${isDone?'#721c24':'#155724'};">${s.status}</span></td>
      <td>${fbCell}</td>
    </tr>`;
  }).join('');
};

window.openFeedbackModal = function(sitId) {
  const modal = document.getElementById('feedbackModal');
  if (!modal) return;
  document.getElementById('fbSitIdLabel').textContent = '#' + sitId;
  document.getElementById('fbSitIdVal').value         = sitId;
  document.getElementById('fbComment').value          = '';
  document.getElementById('fbRating').value           = '0';
  setRating(0);
  modal.style.display = 'flex';
};

window.closeFeedbackModal = function() {
  const modal = document.getElementById('feedbackModal');
  if (modal) modal.style.display = 'none';
};

window.setRating = function(val) {
  document.getElementById('fbRating').value = val;
  document.querySelectorAll('.star').forEach(s => {
    const isOn = parseInt(s.dataset.val) <= val;
    s.textContent = isOn ? '★' : '☆';
    s.style.color = isOn ? '#d4a017' : '#ccc';
  });
};

window.submitFeedback = function() {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  const sit_id  = document.getElementById('fbSitIdVal').value;
  const rating  = parseInt(document.getElementById('fbRating').value);
  const comment = document.getElementById('fbComment').value.trim();

  if (!rating)  { showToast('Please select a rating!', 'error'); return; }
  if (!comment) { showToast('Please write a comment!', 'error'); return; }

  fetch('feedback.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'submit', student_id: student.id, sit_id, rating, comment })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showToast('Feedback submitted! Thank you. 🙏', 'success');
      closeFeedbackModal();
      addNotification({ type:'feedback', icon:'💬', title:'Feedback Submitted', body:`Your feedback for Session #${sit_id} was submitted.` });
      loadStudentHistory();
    } else {
      showToast(data.message || 'Failed to submit feedback.', 'error');
    }
  })
  .catch(() => showToast('Connection error.', 'error'));
};

/* ══════════════════════════════════════════════════════
   STUDENT RESERVATION — Submit + My Reservations
══════════════════════════════════════════════════════ */
window.submitReservation = function() {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) return;

  const purpose  = document.getElementById('resPurpose').value;
  const lab      = document.getElementById('resLab').value;
  const pcNum    = document.getElementById('resSelectedPCNum') ? document.getElementById('resSelectedPCNum').value : '';
  const date     = document.getElementById('resDate').value;
  const time     = document.getElementById('resTime').value;
  const notes    = document.getElementById('resNotes') ? document.getElementById('resNotes').value.trim() : '';
  const msgEl    = document.getElementById('reservationMsg');

  const showResMsg = (txt, ok) => {
    if (!msgEl) return;
    msgEl.style.display    = 'block';
    msgEl.style.background = ok ? '#e8f8f1' : '#fdecea';
    msgEl.style.color      = ok ? '#1a7a4a' : '#b91c1c';
    msgEl.style.border     = ok ? '1px solid #6fcf97' : '1px solid #f87171';
    msgEl.style.borderRadius = '10px';
    msgEl.style.padding    = '11px 16px';
    msgEl.textContent      = txt;
    setTimeout(() => { if (msgEl) msgEl.style.display = 'none'; }, 5000);
  };

  if (!purpose) { showResMsg('⚠️ Please select a purpose.', false); return; }
  if (!lab)     { showResMsg('⚠️ Please select a laboratory.', false); return; }
  if (!pcNum)   { showResMsg('⚠️ Please select a computer from the grid.', false); return; }
  if (!date)    { showResMsg('⚠️ Please select a date.', false); return; }
  if (!time)    { showResMsg('⚠️ Please select a time.', false); return; }

  const today = new Date(); today.setHours(0,0,0,0);
  if (new Date(date) < today) { showResMsg('⚠️ Please select a future date.', false); return; }

  fetch('reservation.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'submit',
      student_id:   student.id,
      student_name: (student.last || '') + ', ' + (student.first || ''),
      lab, purpose, date, time, notes,
      pc_number: parseInt(pcNum)
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showResMsg('✅ Reservation submitted! Waiting for admin approval.', true);
      document.getElementById('resPurpose').value = '';
      document.getElementById('resLab').value     = '';
      document.getElementById('resDate').value    = '';
      document.getElementById('resTime').value    = '';
      document.getElementById('resSelectedPC').value  = '';
      document.getElementById('resSelectedPCNum').value = '';
      if (document.getElementById('resNotes')) document.getElementById('resNotes').value = '';
      addNotification({ type:'reservation', icon:'📅', title:'Reservation Submitted', body:`${lab} PC #${pcNum} — ${date} at ${time}. Status: Pending.` });
      loadMyReservations();
      // Refresh grid to show newly reserved PC
      window._resGridState = null;
      renderPCGrid([], [parseInt(pcNum)]);
    } else {
      showResMsg('❌ ' + (data.message || 'Failed to submit reservation.'), false);
    }
  })
  .catch(() => showResMsg('❌ Connection error. Check XAMPP.', false));
};

window.loadMyReservations = function() {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) return;
  const listEl = document.getElementById('myReservationsList');
  if (!listEl) return;
  listEl.innerHTML = '<div style="text-align:center;padding:30px;color:#aaa;font-size:0.85rem;">⏳ Loading...</div>';

  fetch(`reservation.php?action=getByStudent&id=${student.id}`)
  .then(res => res.json())
  .then(data => {
    const list     = data.reservations || [];
    const cacheKey = 'resStatus_' + student.id;
    const stored   = JSON.parse(localStorage.getItem(cacheKey) || '{}');

    // Detect status changes → push notifications
    list.forEach(r => {
      if (stored[r.id] && stored[r.id] !== r.status) {
        const icon = r.status === 'Approved' ? '✅' : r.status === 'Rejected' ? '❌' : '🔄';
        addNotification({
          type: r.status === 'Approved' ? 'success' : 'alert', icon,
          title: `Reservation ${r.status}`,
          body: `Your reservation for ${r.lab}${r.pc_number ? ' PC #' + r.pc_number : ''} on ${r.date} was ${r.status}.`
        });
      }
      stored[r.id] = r.status;
    });
    localStorage.setItem(cacheKey, JSON.stringify(stored));

    if (list.length === 0) {
      listEl.innerHTML = `<div style="text-align:center;padding:48px 20px;color:#aaa;">
        <div style="font-size:2.5rem;margin-bottom:10px;">📭</div>
        <div style="font-size:0.88rem;font-weight:600;">No reservations yet.</div>
        <div style="font-size:0.78rem;margin-top:4px;color:#bbb;">Make your first reservation above!</div>
      </div>`;
      return;
    }

    // Render as table
    listEl.style.maxHeight = 'none';
    listEl.innerHTML = `
      <div style="overflow-x:auto;border-radius:12px;border:1px solid #e8e0ff;">
        <table style="width:100%;border-collapse:collapse;font-size:0.83rem;min-width:560px;">
          <thead>
            <tr style="background:linear-gradient(135deg,#2d1b69,#4a2a9e);">
              <th style="padding:11px 14px;color:#fff;text-align:left;font-size:0.68rem;letter-spacing:0.07em;font-weight:700;">#</th>
              <th style="padding:11px 14px;color:#fff;text-align:left;font-size:0.68rem;letter-spacing:0.07em;font-weight:700;">LAB</th>
              <th style="padding:11px 14px;color:#fff;text-align:left;font-size:0.68rem;letter-spacing:0.07em;font-weight:700;">PC #</th>
              <th style="padding:11px 14px;color:#fff;text-align:left;font-size:0.68rem;letter-spacing:0.07em;font-weight:700;">PURPOSE</th>
              <th style="padding:11px 14px;color:#fff;text-align:left;font-size:0.68rem;letter-spacing:0.07em;font-weight:700;">DATE</th>
              <th style="padding:11px 14px;color:#fff;text-align:left;font-size:0.68rem;letter-spacing:0.07em;font-weight:700;">TIME</th>
              <th style="padding:11px 14px;color:#fff;text-align:left;font-size:0.68rem;letter-spacing:0.07em;font-weight:700;">STATUS</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((r, i) => {
              const statusColor  = r.status === 'Approved' ? '#1a7a4a' : r.status === 'Rejected' ? '#b91c1c' : '#b7791f';
              const statusBg     = r.status === 'Approved' ? '#e8f8f1' : r.status === 'Rejected' ? '#fdecea' : '#fff8e1';
              const statusBorder = r.status === 'Approved' ? '#6fcf97' : r.status === 'Rejected' ? '#f87171' : '#f6d860';
              const statusIcon   = r.status === 'Approved' ? '✅'      : r.status === 'Rejected' ? '❌'      : '⏳';
              const rowBg        = i % 2 === 0 ? '#fff' : '#faf8ff';
              const pcBadge      = r.pc_number
                ? `<span style="background:linear-gradient(135deg,#ede8fc,#f5f0ff);color:#6c3fc7;
                       padding:3px 10px;border-radius:7px;font-weight:700;font-size:0.78rem;
                       border:1px solid #d6ccf8;">🖥️ PC ${r.pc_number}</span>`
                : `<span style="color:#ccc;font-size:0.8rem;">—</span>`;
              return `<tr style="background:${rowBg};border-bottom:1px solid #f0ebff;"
                          onmouseover="this.style.background='#f0ebff80'" onmouseout="this.style.background='${rowBg}'">
                <td style="padding:10px 14px;color:#a090c8;font-size:0.74rem;font-weight:600;">${i + 1}</td>
                <td style="padding:10px 14px;">
                  <span style="background:#ede8fc;color:#4a2a9e;padding:3px 10px;border-radius:7px;font-weight:700;font-size:0.79rem;">${r.lab}</span>
                </td>
                <td style="padding:10px 14px;">${pcBadge}</td>
                <td style="padding:10px 14px;color:#4a3880;font-size:0.81rem;">${r.purpose}</td>
                <td style="padding:10px 14px;color:#6a5a9a;white-space:nowrap;font-size:0.81rem;">📆 ${r.date || '—'}</td>
                <td style="padding:10px 14px;color:#6a5a9a;white-space:nowrap;font-size:0.81rem;">⏰ ${formatTimeAdmin(r.time)}</td>
                <td style="padding:10px 14px;">
                  <span style="padding:4px 12px;border-radius:20px;font-size:0.75rem;font-weight:700;white-space:nowrap;
                               background:${statusBg};color:${statusColor};border:1px solid ${statusBorder};">
                    ${statusIcon} ${r.status}
                  </span>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      <div style="font-size:0.74rem;color:#b0a0d0;text-align:right;margin-top:8px;padding-right:2px;">
        ${list.length} reservation${list.length !== 1 ? 's' : ''} total
      </div>`;
  })
  .catch(() => {
    if (listEl) listEl.innerHTML = '<div style="text-align:center;color:#e74c3c;padding:20px;font-size:0.85rem;">❌ Failed to load reservations.</div>';
  });
};

/* ══════════════════════════════════════════════════════
   PC GRID / COMPUTER AVAILABILITY
══════════════════════════════════════════════════════ */

// Software available per lab (static data)
const LAB_SOFTWARE = {
  'Lab 524': [
    { name:'Visual Studio Code', version:'v1.85.1', tag:'CODE EDITOR',      desc:'Lightweight code editor with extensions' },
    { name:'XAMPP',              version:'v8.2.12',  tag:'DEVELOPMENT SERVER', desc:'Apache, MySQL, PHP, Perl stack' },
    { name:'NetBeans',           version:'v20.0',    tag:'IDE',              desc:'Java & PHP development IDE' },
    { name:'MySQL Workbench',    version:'v8.0',     tag:'DATABASE TOOL',    desc:'Visual MySQL database design' },
  ],
  'Lab 526': [
    { name:'Visual Studio Code', version:'v1.85.1', tag:'CODE EDITOR',      desc:'Lightweight code editor with extensions' },
    { name:'Eclipse IDE',        version:'v2023-12', tag:'IDE',              desc:'Java & enterprise development' },
    { name:'JDK',                version:'v21.0',    tag:'RUNTIME',          desc:'Java Development Kit' },
    { name:'XAMPP',              version:'v8.2.12',  tag:'DEVELOPMENT SERVER', desc:'Apache, MySQL, PHP, Perl stack' },
  ],
  'Lab 528': [
    { name:'Visual Studio Code', version:'v1.85.1', tag:'CODE EDITOR',      desc:'Lightweight code editor with extensions' },
    { name:'Docker',             version:'v24.0.6',  tag:'CONTAINERIZATION', desc:'Container platform' },
    { name:'MongoDB Compass',    version:'v1.40.0',  tag:'DATABASE TOOL',    desc:'MongoDB GUI' },
    { name:'XAMPP',              version:'v8.2.12',  tag:'DEVELOPMENT SERVER', desc:'Apache, MySQL, PHP, Perl stack' },
    { name:'React DevTools',     version:'v4.28.0',  tag:'DEVELOPMENT TOOL', desc:'React component debugging' },
    { name:'VS Code Extensions', version:'vVarious', tag:'EXTENSIONS',       desc:'React, Vue, Angular extensions' },
    { name:'Node.js',            version:'v20.10.0', tag:'RUNTIME',          desc:'JavaScript runtime for server-side development' },
  ],
  'Lab 530': [
    { name:'Visual Studio Code', version:'v1.85.1', tag:'CODE EDITOR',      desc:'Lightweight code editor with extensions' },
    { name:'Python',             version:'v3.12.0',  tag:'RUNTIME',          desc:'Python interpreter' },
    { name:'Jupyter Notebook',   version:'v7.0',     tag:'DATA SCIENCE',     desc:'Interactive notebook for data analysis' },
    { name:'XAMPP',              version:'v8.2.12',  tag:'DEVELOPMENT SERVER', desc:'Apache, MySQL, PHP, Perl stack' },
  ],
  'Lab 542': [
    { name:'Visual Studio',      version:'v2022',    tag:'IDE',              desc:'Full-featured Microsoft IDE' },
    { name:'.NET Framework',     version:'v4.8',     tag:'FRAMEWORK',        desc:'Microsoft .NET runtime' },
    { name:'SQL Server',         version:'v2022',    tag:'DATABASE',         desc:'Microsoft SQL Server Express' },
    { name:'XAMPP',              version:'v8.2.12',  tag:'DEVELOPMENT SERVER', desc:'Apache, MySQL, PHP, Perl stack' },
  ],
};

// Color tags for software
const TAG_COLORS = {
  'CODE EDITOR':       '#d4a017',
  'CONTAINERIZATION':  '#0ea5e9',
  'DATABASE TOOL':     '#8b5cf6',
  'DEVELOPMENT SERVER':'#10b981',
  'DEVELOPMENT TOOL':  '#f59e0b',
  'EXTENSIONS':        '#6366f1',
  'RUNTIME':           '#ec4899',
  'IDE':               '#14b8a6',
  'DATA SCIENCE':      '#f97316',
  'FRAMEWORK':         '#a855f7',
  'DATABASE':          '#0f766e',
};

window._resSelectedPC  = 0;   // currently picked PC number
window._resGridOccupied = [];
window._resGridReserved = [];
window._resGridLab      = '';

/* Called when the lab <select> in the form changes */
window.onResLabChange = function() {
  const lab  = document.getElementById('resLab').value;
  const date = document.getElementById('resDate').value;
  // sync grid lab buttons
  switchGridLab(lab, false);
  // clear selected PC
  clearSelectedPC();
  if (lab && date) loadLabAvailability(lab, date);
};

/* Called when the date input changes */
window.onResDateChange = function() {
  const lab  = document.getElementById('resLab').value;
  const date = document.getElementById('resDate').value;
  clearSelectedPC();
  if (lab && date) loadLabAvailability(lab, date);
};

/* Clicking a lab button in the grid header */
window.switchGridLab = function(lab, syncSelect = true) {
  // Sync the form select
  if (syncSelect) {
    const sel = document.getElementById('resLab');
    if (sel) sel.value = lab;
  }
  // Update active button styles
  document.querySelectorAll('.grid-lab-btn').forEach(btn => {
    const active = btn.getAttribute('data-lab') === lab;
    btn.style.background   = active ? 'rgba(255,255,255,0.25)' : 'transparent';
    btn.style.color        = active ? '#fff'                   : 'rgba(255,255,255,0.75)';
    btn.style.borderColor  = active ? '#fff'                   : 'rgba(255,255,255,0.35)';
  });
  // Update title
  const titleEl = document.getElementById('gridLabTitle');
  if (titleEl) titleEl.textContent = lab || 'Select a Lab';

  // Update software list
  renderLabSoftware(lab);

  const date = document.getElementById('resDate').value;
  clearSelectedPC();
  if (lab && date) loadLabAvailability(lab, date);
  else {
    const grid = document.getElementById('pcGrid');
    if (grid) grid.innerHTML = '<div style="color:#8272b0;text-align:center;padding:28px 0;font-size:0.85rem;">Select a date to view availability.</div>';
    const cntEl = document.getElementById('gridAvailCount');
    if (cntEl) cntEl.textContent = 'Choose a date to see availability';
  }
};

function clearSelectedPC() {
  window._resSelectedPC = 0;
  const pcEl  = document.getElementById('resSelectedPC');
  const numEl = document.getElementById('resSelectedPCNum');
  if (pcEl)  pcEl.value  = '';
  if (numEl) numEl.value = '';
}

/* Fetch availability from server and render grid */
function loadLabAvailability(lab, date) {
  const grid  = document.getElementById('pcGrid');
  const cntEl = document.getElementById('gridAvailCount');
  if (grid)  grid.innerHTML = '<div style="color:#8272b0;text-align:center;padding:28px 0;font-size:0.85rem;">Loading availability...</div>';
  if (cntEl) cntEl.textContent = 'Loading...';

  fetch(`reservation.php?action=getAvailability&lab=${encodeURIComponent(lab)}&date=${date}`)
    .then(r => r.json())
    .then(data => {
      window._resGridOccupied = (data.occupied || []).map(Number);
      window._resGridReserved = (data.reserved || []).map(Number);
      window._resGridLab      = lab;
      renderPCGrid(window._resGridOccupied, window._resGridReserved);
    })
    .catch(() => {
      // If server doesn't have getAvailability yet, still show an empty grid
      window._resGridOccupied = [];
      window._resGridReserved = [];
      window._resGridLab      = lab;
      renderPCGrid([], []);
    });
}

/* Render the 50-PC grid (5 rows × 10 columns) */
function renderPCGrid(occupied, reserved) {
  const grid  = document.getElementById('pcGrid');
  const cntEl = document.getElementById('gridAvailCount');
  if (!grid) return;

  const totalPCs   = 50;
  const rows       = [
    { label: 'ROW A — PCS 1–10',   start: 1  },
    { label: 'ROW B — PCS 11–20',  start: 11 },
    { label: 'ROW C — PCS 21–30',  start: 21 },
    { label: 'ROW D — PCS 31–40',  start: 31 },
    { label: 'ROW E — PCS 41–50',  start: 41 },
  ];

  let availCount = 0;
  let html = '';

  rows.forEach(row => {
    html += `<div style="margin-bottom:14px;">
      <div style="font-size:0.68rem;font-weight:700;color:#8272b0;letter-spacing:0.08em;margin-bottom:7px;">${row.label}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">`;

    for (let pc = row.start; pc < row.start + 10; pc++) {
      const isOccupied = occupied.includes(pc);
      const isReserved = reserved.includes(pc);
      const isPicked   = window._resSelectedPC === pc;
      const isAvail    = !isOccupied && !isReserved;
      if (isAvail) availCount++;

      let bg, border, cursor, titleTxt;
      if (isPicked)   { bg = 'linear-gradient(135deg,#7c4fd4,#4a2a9e)'; border = '#7c4fd4'; cursor = 'pointer'; titleTxt = `PC ${pc} — Your Pick`; }
      else if (isOccupied) { bg = '#fdecea'; border = '#f87171'; cursor = 'not-allowed'; titleTxt = `PC ${pc} — Occupied`; }
      else if (isReserved) { bg = '#fff8e1'; border = '#f6d860'; cursor = 'not-allowed'; titleTxt = `PC ${pc} — Reserved`; }
      else             { bg = '#e8f8f1'; border = '#6fcf97'; cursor = 'pointer'; titleTxt = `PC ${pc} — Available`; }

      const txtColor = isPicked ? '#fff' : '#1e1240';
      const onClick  = (isOccupied || isReserved) ? '' : `onclick="selectPC(${pc})"`;
      html += `<div ${onClick}
        onmouseenter="showPCTooltip(event,'${titleTxt}')"
        onmouseleave="hidePCTooltip()"
        style="width:52px;height:52px;border-radius:9px;border:1.5px solid ${border};
               background:${bg};display:flex;flex-direction:column;align-items:center;
               justify-content:center;cursor:${cursor};transition:all 0.18s;
               ${isPicked ? 'box-shadow:0 4px 14px rgba(124,79,212,0.5);transform:scale(1.08);' : ''}
               ${isAvail && !isPicked ? 'box-shadow:0 2px 6px rgba(0,0,0,0.06);' : ''}">
        <span style="font-size:1.1rem;">${isPicked ? '✔' : isOccupied ? '👤' : isReserved ? '🔒' : '🖥️'}</span>
        <span style="font-size:0.65rem;font-weight:700;color:${isPicked?'#fff':'#4a3880'};margin-top:2px;">${pc}</span>
      </div>`;
    }
    html += '</div></div>';
  });

  grid.innerHTML = html;

  const availText = `${availCount} of ${totalPCs} computers available`;
  if (cntEl) cntEl.textContent = availText;

  // Availability counter below grid
  const existing = document.getElementById('gridAvailFooter');
  if (existing) existing.remove();
  const footer = document.createElement('div');
  footer.id = 'gridAvailFooter';
  footer.style.cssText = 'text-align:right;font-size:0.78rem;color:#8272b0;font-weight:600;margin-top:4px;';
  footer.textContent = availText;
  grid.after(footer);
}

window.selectPC = function(pcNum) {
  window._resSelectedPC = pcNum;
  const pcEl  = document.getElementById('resSelectedPC');
  const numEl = document.getElementById('resSelectedPCNum');
  if (pcEl)  pcEl.value  = `PC ${pcNum} — Available`;
  if (numEl) numEl.value = pcNum;
  // Re-render grid to show pick
  renderPCGrid(window._resGridOccupied, window._resGridReserved);
  showToast(`PC ${pcNum} selected!`, 'success');
};

window.showPCTooltip = function(event, text) {
  const tip = document.getElementById('pcTooltip');
  if (!tip) return;
  tip.textContent = text;
  tip.style.display = 'block';
  tip.style.left = (event.clientX + 12) + 'px';
  tip.style.top  = (event.clientY - 10) + 'px';
};
window.hidePCTooltip = function() {
  const tip = document.getElementById('pcTooltip');
  if (tip) tip.style.display = 'none';
};

function renderLabSoftware(lab) {
  const wrap     = document.getElementById('labSoftwareList');
  const nameEl   = document.getElementById('softwareLabName');
  const gridEl   = document.getElementById('softwareGrid');
  if (!wrap || !gridEl) return;

  const sw = LAB_SOFTWARE[lab];
  if (!sw || sw.length === 0) { wrap.style.display = 'none'; return; }

  wrap.style.display = 'block';
  if (nameEl) nameEl.textContent = lab;

  gridEl.innerHTML = sw.map(s => {
    const tagColor = TAG_COLORS[s.tag] || '#6c3fc7';
    return `<div style="background:#faf8ff;border:1px solid #e8e0ff;border-radius:10px;padding:12px 14px;">
      <div style="font-weight:700;color:#1e1240;font-size:0.88rem;margin-bottom:3px;">${s.name}</div>
      <div style="color:${tagColor};font-size:0.75rem;font-weight:700;margin-bottom:4px;">${s.version}</div>
      <span style="display:inline-block;background:${tagColor}18;color:${tagColor};
                   font-size:0.65rem;font-weight:700;letter-spacing:0.07em;
                   padding:2px 8px;border-radius:20px;margin-bottom:6px;">${s.tag}</span>
      <div style="font-size:0.78rem;color:#6a5a9a;">${s.desc}</div>
    </div>`;
  }).join('');
}

/* ══════════════════════════════════════════════════════
   NOTIFICATIONS
══════════════════════════════════════════════════════ */
function _notifKey() {
  const s = JSON.parse(localStorage.getItem('loggedStudent'));
  return s ? 'notifs_' + s.id : null;
}

window.addNotification = function(notif) {
  const key = _notifKey();
  if (!key) return;
  const list = JSON.parse(localStorage.getItem(key) || '[]');

  // Support both old string format and new object format
  const entry = typeof notif === 'string'
    ? { id: Date.now(), type: 'info', icon: '🔔', title: 'Notification', body: notif, read: false, time: new Date().toISOString() }
    : { id: Date.now(), type: notif.type || 'info', icon: notif.icon || '🔔', title: notif.title || 'Notification', body: notif.body || '', read: false, time: new Date().toISOString() };

  list.unshift(entry);
  if (list.length > 50) list.splice(50);
  localStorage.setItem(key, JSON.stringify(list));
  renderNotifications();
};

window._notifFilter = 'all';

window.filterNotifications = function(filter) {
  window._notifFilter = filter;
  ['All','Unread','Read'].forEach(f => {
    const btn = document.getElementById('nf' + f);
    if (!btn) return;
    const active = filter === f.toLowerCase();
    btn.style.borderBottomColor = active ? '#6c3fc7' : 'transparent';
    btn.style.color             = active ? '#6c3fc7' : '#8272b0';
    btn.style.fontWeight        = active ? '700'     : '600';
  });
  renderNotifications();
};

window.renderNotifications = function() {
  const key  = _notifKey();
  const all  = key ? JSON.parse(localStorage.getItem(key) || '[]') : [];
  const filter = window._notifFilter || 'all';
  const list   = filter === 'unread' ? all.filter(n => !n.read) : filter === 'read' ? all.filter(n => n.read) : all;

  const unread  = all.filter(n => !n.read).length;
  const badge   = document.getElementById('notifBadge');
  if (badge) { badge.style.display = unread > 0 ? 'block' : 'none'; badge.textContent = unread > 9 ? '9+' : unread; }

  const countEl = document.getElementById('notifCountLabel');
  if (countEl) countEl.textContent = unread > 0 ? `${unread} unread notification${unread > 1 ? 's' : ''}` : 'All caught up!';

  const el = document.getElementById('notifList');
  if (!el) return;

  if (list.length === 0) {
    el.innerHTML = `<div style="text-align:center;padding:60px 20px;color:#aaa;background:#fff;border-radius:16px;border:1px solid #e0d8ff;">
      <div style="font-size:3rem;margin-bottom:10px;">🔕</div>
      <div style="font-size:0.9rem;font-weight:600;color:#8272b0;">No notifications yet</div>
      <div style="font-size:0.8rem;margin-top:4px;">You're all caught up!</div></div>`;
    return;
  }

  const bgMap = { reservation:'#f0ebff', success:'#e8f8f1', alert:'#fdecea', feedback:'#fff8e1', info:'#e8f4fd' };

  el.innerHTML = list.map(n => {
    const iconBg = bgMap[n.type] || '#f0f0f0';
    const icon   = n.icon  || '🔔';
    const title  = n.title || n.message || 'Notification';
    const body   = n.body  || '';
    const timeStr = n.time ? timeAgo(n.time) : (n.time || '');
    return `
      <div class="notif-item-card ${n.read ? '' : 'unread'}" onclick="markRead(${n.id})">
        <div class="notif-icon-wrap" style="background:${iconBg};">${icon}</div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
            <div style="font-size:0.88rem;font-weight:${n.read?'500':'700'};color:#2d1b69;">${title}</div>
            <div style="font-size:0.7rem;color:#b0a0d0;white-space:nowrap;">${timeStr}</div>
          </div>
          <div style="font-size:0.81rem;color:#6a5a9a;margin-top:3px;word-break:break-word;">${body}</div>
          ${!n.read ? '<div style="margin-top:6px;display:inline-block;width:7px;height:7px;border-radius:50%;background:#7c4fd4;"></div>' : ''}
        </div>
      </div>`;
  }).join('');
};

window.markRead = function(id) {
  const key  = _notifKey(); if (!key) return;
  const list = JSON.parse(localStorage.getItem(key) || '[]').map(n => n.id === id ? { ...n, read: true } : n);
  localStorage.setItem(key, JSON.stringify(list));
  renderNotifications();
};

window.markAllRead = function() {
  const key  = _notifKey(); if (!key) return;
  const list = JSON.parse(localStorage.getItem(key) || '[]').map(n => ({ ...n, read: true }));
  localStorage.setItem(key, JSON.stringify(list));
  renderNotifications();
  showToast('All notifications marked as read.', 'success');
};

window.clearAllNotifications = function() {
  const key = _notifKey(); if (!key) return;
  if (!confirm('Clear all notifications?')) return;
  localStorage.setItem(key, '[]');
  renderNotifications();
  showToast('Notifications cleared.', 'success');
};

function pollReservationStatus() {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) return;
  fetch(`reservation.php?action=getByStudent&id=${student.id}`)
  .then(res => res.json())
  .then(data => {
    const list     = data.reservations || [];
    const cacheKey = 'resStatus_' + student.id;
    const stored   = JSON.parse(localStorage.getItem(cacheKey) || '{}');
    list.forEach(r => {
      if (stored[r.id] && stored[r.id] !== r.status) {
        const icon = r.status === 'Approved' ? '✅' : r.status === 'Rejected' ? '❌' : '🔄';
        addNotification({ type: r.status === 'Approved' ? 'success' : 'alert', icon, title: `Reservation ${r.status}`, body: `Your reservation for ${r.lab} on ${r.date} was ${r.status}.` });
        showToast(`${icon} Reservation for ${r.lab} was ${r.status}!`, r.status === 'Approved' ? 'success' : 'error');
      }
      stored[r.id] = r.status;
    });
    localStorage.setItem(cacheKey, JSON.stringify(stored));
  })
  .catch(() => {});
}

/* ══════════════════════════════════════════════════════
   DATE / TIME HELPERS
══════════════════════════════════════════════════════ */
function timeAgo(isoStr) {
  if (!isoStr) return '';
  try {
    const diff = Date.now() - new Date(isoStr).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1)  return 'Just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  } catch { return ''; }
}

/* ══════════════════════════════════════════════════════
   LEADERBOARD
══════════════════════════════════════════════════════ */
let _lbData    = [];
let _lbSort    = 'points';
let _anlCharts = {};

window.loadLeaderboard = function(sortBy) {
  _lbSort = sortBy || 'points';

  // Update sort buttons (works on both student and admin pages since IDs are shared)
  ['points','sitin','hours'].forEach(k => {
    const btn = document.getElementById('lbBtn-' + k);
    if (!btn) return;
    const active = k === _lbSort;
    btn.style.background  = active ? 'linear-gradient(135deg,#7c4fd4,#4a2a9e)' : '#f5f3ff';
    btn.style.color       = active ? '#fff'    : '#6c3fc7';
    btn.style.borderColor = active ? '#7c4fd4' : '#d6ccf8';
  });

  const body = document.getElementById('lbBody');
  if (body) body.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:#aaa;">Loading...</td></tr>';

  fetch('points.php?action=leaderboard')
  .then(r => r.json())
  .then(data => {
    _lbData = data.leaderboard || [];

    // Compute weighted score: 60% points + 30% sit-in hours + 20% sit-in count
    // Normalize each metric to 0-100 first
    const maxPts  = Math.max(1, ..._lbData.map(s => parseInt(s.points)       || 0));
    const maxHrs  = Math.max(1, ..._lbData.map(s => parseInt(s.total_minutes)|| 0));
    const maxSit  = Math.max(1, ..._lbData.map(s => parseInt(s.sitin_count)  || 0));
    _lbData.forEach(s => {
      const pts  = (parseInt(s.points)        || 0) / maxPts * 100;
      const hrs  = (parseInt(s.total_minutes) || 0) / maxHrs * 100;
      const sit  = (parseInt(s.sitin_count)   || 0) / maxSit * 100;
      s._weightedScore = (pts * 0.6) + (hrs * 0.3) + (sit * 0.2);
    });

    // Sort
    _lbData.sort((a, b) => {
      if (_lbSort === 'sitin')  return parseInt(b.sitin_count)    - parseInt(a.sitin_count);
      if (_lbSort === 'hours')  return parseInt(b.total_minutes)  - parseInt(a.total_minutes);
      if (_lbSort === 'points') return parseInt(b.points)         - parseInt(a.points);
      return (b._weightedScore || 0) - (a._weightedScore || 0);
    });

    renderPodium(_lbData.slice(0, 3));
    renderLeaderboardTable(_lbData);
    renderMyRank(_lbData);
  })
  .catch(() => {
    if (body) body.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#e74c3c;padding:30px;">Failed to load leaderboard.</td></tr>';
  });
};

function renderPodium(top3) {
  const el = document.getElementById('lbPodium');
  if (!el) return;

  const medals = ['🥇','🥈','🥉'];
  const heights = ['110px','90px','80px'];
  const bgColors = ['linear-gradient(135deg,#f6d860,#d4a017)','linear-gradient(135deg,#c8d6e5,#95a5a6)','linear-gradient(135deg,#f0a57c,#c87941)'];
  const order = top3.length >= 2 ? [1, 0, 2] : [0]; // 2nd, 1st, 3rd

  const items = order.filter(i => top3[i]).map(i => {
    const s    = top3[i];
    const val  = _lbSort === 'sitin' ? `${s.sitin_count} sit-ins`
               : _lbSort === 'hours' ? `${Math.floor(s.total_minutes/60)}h ${s.total_minutes%60}m`
               : `${s.points} pts`;
    return `
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
        <div style="font-size:1.6rem;">${medals[i]}</div>
        <div style="font-size:0.72rem;font-weight:700;color:#2d1b69;text-align:center;max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${s.first_name}<br>${s.last_name}</div>
        <div style="background:${bgColors[i]};border-radius:10px 10px 0 0;width:74px;height:${heights[i]};display:flex;align-items:flex-start;justify-content:center;padding-top:8px;">
          <div style="font-size:0.72rem;font-weight:800;color:#fff;">${val}</div>
        </div>
      </div>`;
  });

  el.innerHTML = items.join('');
}

function renderLeaderboardTable(data) {
  const body = document.getElementById('lbBody');
  if (!body) return;

  if (data.length === 0) {
    body.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:#aaa;">No data yet. Start sitting in!</td></tr>';
    return;
  }

  const medals = ['🥇','🥈','🥉'];

  body.innerHTML = data.map((s, i) => {
    const rank    = i + 1;
    const medal   = medals[i] || '';
    const hours   = Math.floor(s.total_minutes / 60);
    const mins    = parseInt(s.total_minutes) % 60;
    const hoursStr = `${hours}h ${mins}m`;
    const rowBg   = rank <= 3 ? 'background:#fffdf0;' : (i % 2 === 0 ? 'background:#faf8ff;' : '');

    // Highlight logged-in student
    const student  = JSON.parse(localStorage.getItem('loggedStudent') || 'null');
    const isMe     = student && student.id === s.id;
    const meStyle  = isMe ? 'font-weight:700;color:#6c3fc7;' : '';

    return `<tr style="${rowBg}${isMe ? 'outline:2px solid #c8b8f8;outline-offset:-2px;' : ''}">
      <td style="padding:11px 16px;${meStyle}">${medal} ${rank}</td>
      <td style="padding:11px 16px;${meStyle}">${s.last_name}, ${s.first_name}${isMe ? ' <span style="background:#ede8fc;color:#6c3fc7;font-size:0.68rem;padding:2px 7px;border-radius:10px;font-weight:700;margin-left:4px;">You</span>' : ''}</td>
      <td style="padding:11px 16px;color:#8272b0;font-size:0.8rem;">${s.course} · Yr${s.year_level}</td>
      <td style="padding:11px 16px;text-align:center;${meStyle}">${s.sitin_count}</td>
      <td style="padding:11px 16px;text-align:center;color:#6a5a9a;">${hoursStr}</td>
      <td style="padding:11px 16px;text-align:center;">
        <span style="background:linear-gradient(135deg,#f5f3ff,#ede8fc);color:#6c3fc7;padding:3px 12px;border-radius:20px;font-weight:800;font-size:0.85rem;border:1px solid #d6ccf8;">${s.points}</span>
      </td>
    </tr>`;
  }).join('');
}

function renderMyRank(data) {
  const el      = document.getElementById('myRankCard');
  const textEl  = document.getElementById('myRankText');
  const student = JSON.parse(localStorage.getItem('loggedStudent') || 'null');
  if (!el || !student) return;

  const idx = data.findIndex(s => s.id === student.id);
  if (idx === -1) { el.style.display = 'none'; return; }

  const rank  = idx + 1;
  const s     = data[idx];
  const medals = ['🥇','🥈','🥉'];
  const medal  = medals[idx] || `#${rank}`;
  const hrs    = Math.floor(s.total_minutes / 60);
  const m      = parseInt(s.total_minutes) % 60;

  el.style.display = 'block';
  textEl.textContent = `${medal} You are ranked ${rank} of ${data.length} · ${s.sitin_count} sit-ins · ${hrs}h ${m}m · ${s.points} pts`;
}


/* ══════════════════════════════════════════════════════
   ANALYTICS
══════════════════════════════════════════════════════ */
window.loadAnalytics = function() {
  const from = document.getElementById('analyticsFrom')?.value || '';
  const to   = document.getElementById('analyticsTo')?.value   || '';

  let url = 'points.php?action=analytics';
  if (from) url += '&from=' + from;
  if (to)   url += '&to='   + to;

  fetch(url)
  .then(r => r.json())
  .then(data => {
    const byLab    = data.by_lab    || [];
    const byCourse = data.by_course || [];
    const byDate   = data.by_date   || [];
    const byHour   = data.by_hour   || [];

    // Summary cards
    const totalSitins = byDate.reduce((s, d) => s + parseInt(d.count), 0) ||
                        byLab.reduce((s, d) => s + parseInt(d.count), 0);
    const topLab  = byLab[0]?.lab   || '—';
    const peakHr  = byHour.sort((a,b) => b.count - a.count)[0];
    const peakStr = peakHr ? formatHour(peakHr.hour) : '—';

    const el = id => document.getElementById(id);
    if (el('anlTotalSitins')) el('anlTotalSitins').textContent = totalSitins || byLab.reduce((s,d)=>s+parseInt(d.count),0);
    if (el('anlTopLab'))      el('anlTopLab').textContent      = topLab.length > 8 ? topLab.slice(0,8)+'…' : topLab;
    if (el('anlPeakHour'))    el('anlPeakHour').textContent    = peakStr;

    // Destroy old charts
    Object.values(_anlCharts).forEach(c => { try { c.destroy(); } catch(e){} });
    _anlCharts = {};

    const purple = ['#7c4fd4','#4a2a9e','#9b6fe8','#c8b8f8','#d6ccf8','#ede8fc'];
    const teal   = ['#36b9cc','#1cc88a','#f6c23e','#e74a3b','#4e73df','#858796'];

    // Lab chart
    buildChart('anlLabChart', 'bar', byLab.map(d=>d.lab), byLab.map(d=>d.count), 'Sit-ins', purple, 'lab');

    // Course chart
    buildChart('anlCourseChart', 'doughnut', byCourse.map(d=>d.course), byCourse.map(d=>d.count), 'Sit-ins', teal, 'course');

    // Date trend
    buildChart('anlDateChart', 'line', byDate.map(d=>d.date), byDate.map(d=>d.count), 'Daily Sit-ins', ['#7c4fd4'], 'date');

    // Hour of day
    const allHours = Array.from({length:24},(_,i)=>i);
    const hourMap  = Object.fromEntries((data.by_hour||[]).map(h=>[parseInt(h.hour),parseInt(h.count)]));
    buildChart('anlHourChart', 'bar', allHours.map(h=>formatHour(h)), allHours.map(h=>hourMap[h]||0), 'Sit-ins', purple, 'hour');
  })
  .catch(e => console.error('Analytics error:', e));
};

window.resetAnalytics = function() {
  const f = document.getElementById('analyticsFrom');
  const t = document.getElementById('analyticsTo');
  if (f) f.value = '';
  if (t) t.value = '';
  loadAnalytics();
};

function buildChart(canvasId, type, labels, data, label, colors, key) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  const isLine = type === 'line';
  const isDoughnut = type === 'doughnut';

  const datasets = [{
    label,
    data,
    backgroundColor: isDoughnut ? colors : (isLine ? 'rgba(124,79,212,0.12)' : colors[0]),
    borderColor:     isLine ? colors[0] : (isDoughnut ? colors : colors[0]),
    borderWidth:     isLine ? 2 : 1,
    fill:            isLine,
    tension:         isLine ? 0.4 : undefined,
    pointBackgroundColor: isLine ? colors[0] : undefined,
    pointRadius:     isLine ? 3 : undefined,
    borderRadius:    (!isLine && !isDoughnut) ? 6 : undefined,
  }];

  _anlCharts[key] = new Chart(ctx, {
    type,
    data: { labels, datasets },
    options: {
      responsive: true,
      plugins: {
        legend: { display: isDoughnut, position: 'bottom', labels: { font: { size: 10 } } }
      },
      scales: isDoughnut ? {} : {
        y: { beginAtZero: true, ticks: { font: { size: 10 } } },
        x: { ticks: { font: { size: 10 }, maxRotation: 45 } }
      }
    }
  });
}

function formatHour(h) {
  const hr = parseInt(h);
  if (hr === 0)  return '12am';
  if (hr < 12)   return hr + 'am';
  if (hr === 12) return '12pm';
  return (hr - 12) + 'pm';
}


/* ══════════════════════════════════════════════════════
   REWARDS / POINTS
══════════════════════════════════════════════════════ */
let _rwSelected = null;

window.toggleCustomReason = function(val) {
  const wrap = document.getElementById('rwCustomReasonWrap');
  if (wrap) wrap.style.display = val === 'Custom' ? 'block' : 'none';
};

window.rwSearchStudent = function() {
  const q = (document.getElementById('rwSearchQ')?.value || '').trim();
  if (!q) { showToast('Enter a name or ID.', 'error'); return; }

  fetch(`students.php?action=search&q=${encodeURIComponent(q)}`)
  .then(r => r.json())
  .then(data => {
    const box  = document.getElementById('rwSearchResults');
    const list = data.students || [];
    if (!box) return;
    if (list.length === 0) {
      box.innerHTML = '<div style="color:#e74c3c;font-size:0.82rem;padding:6px;">No student found.</div>';
      return;
    }
    box.innerHTML = list.map(s => `
      <div onclick="rwSelectStudent('${s.id}','${s.last_name}','${s.first_name}','${s.course}','${s.year_level}',${s.points||0})"
        style="padding:9px 12px;border:1px solid #e8e0ff;border-radius:8px;margin-bottom:6px;cursor:pointer;
               background:#faf8ff;transition:all .15s;font-size:0.83rem;"
        onmouseover="this.style.background='#ede8fc'" onmouseout="this.style.background='#faf8ff'">
        <strong style="color:#2d1b69;">${s.id}</strong> — ${s.last_name}, ${s.first_name}
        <span style="color:#8272b0;"> · ${s.course} Yr${s.year_level}</span>
        <span style="float:right;color:#6c3fc7;font-weight:700;">${s.points||0} pts</span>
      </div>`).join('');
  })
  .catch(() => showToast('Search failed.', 'error'));
};

window.rwSelectStudent = function(id, last, first, course, level, points) {
  _rwSelected = { id, last, first, course, level, points };
  document.getElementById('rwStudentId').value = id;

  const nameEl  = document.getElementById('rwStudentName');
  const infoEl  = document.getElementById('rwStudentInfo');
  const ptsEl   = document.getElementById('rwCurrentPoints');
  const wrap    = document.getElementById('rwSelectedStudent');
  const results = document.getElementById('rwSearchResults');

  if (nameEl)  nameEl.textContent  = `${last}, ${first}`;
  if (infoEl)  infoEl.textContent  = `${course} · Year ${level}`;
  if (ptsEl)   ptsEl.textContent   = `${points} pts`;
  if (wrap)    wrap.style.display  = 'block';
  if (results) results.innerHTML   = '';
  document.getElementById('rwSearchQ').value = '';
};

window.assignPoints = function() {
  const id     = document.getElementById('rwStudentId')?.value;
  const pts    = parseInt(document.getElementById('rwPoints')?.value || 0);
  const reason = document.getElementById('rwReason')?.value === 'Custom'
    ? (document.getElementById('rwCustomReason')?.value.trim() || 'Admin Award')
    : (document.getElementById('rwReason')?.value || 'Admin Award');

  const msgEl = document.getElementById('rewardMsg');
  const showMsg = (txt, ok) => {
    if (!msgEl) return;
    msgEl.style.display    = 'block';
    msgEl.style.background = ok ? '#e8f8f1' : '#fdecea';
    msgEl.style.color      = ok ? '#1a7a4a' : '#b91c1c';
    msgEl.style.border     = ok ? '1px solid #6fcf97' : '1px solid #f87171';
    msgEl.textContent      = txt;
    setTimeout(() => { msgEl.style.display = 'none'; }, 4000);
  };

  if (!id)       { showMsg('⚠️ Please select a student first.', false); return; }
  if (!pts || pts < 1) { showMsg('⚠️ Enter a valid points amount.', false); return; }

  fetch('points.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'assignPoints', student_id: id, points: pts, reason })
  })
  .then(r => r.json())
  .then(data => {
    if (data.success) {
      showMsg(`✅ ${pts} pts awarded to ${_rwSelected?.first || id}!`, true);
      showToast(`🎖️ ${pts} points awarded!`, 'success');
      document.getElementById('rwPoints').value = '';
      // Update current points display
      if (_rwSelected) {
        _rwSelected.points += pts;
        const ptsEl = document.getElementById('rwCurrentPoints');
        if (ptsEl) ptsEl.textContent = `${_rwSelected.points} pts`;
      }
      loadRewards();
    } else {
      showMsg('❌ ' + (data.message || 'Failed.'), false);
    }
  })
  .catch(() => showMsg('❌ Connection error.', false));
};

window.loadRewards = function() {
  // Top earners list
  fetch('points.php?action=leaderboard')
  .then(r => r.json())
  .then(data => {
    const list = (data.leaderboard || []).sort((a,b) => parseInt(b.points) - parseInt(a.points)).slice(0, 10);
    const el   = document.getElementById('rewardsTopList');
    if (!el) return;
    if (list.length === 0) {
      el.innerHTML = '<div style="color:#aaa;text-align:center;padding:20px;font-size:0.85rem;">No points assigned yet.</div>';
      return;
    }
    const medals = ['🥇','🥈','🥉'];
    el.innerHTML = list.map((s, i) => `
      <div style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;
                  margin-bottom:6px;background:${i<3?'#fffdf0':'#faf8ff'};border:1px solid ${i<3?'#f6e6a0':'#ede8fc'};">
        <div style="font-size:1.2rem;min-width:28px;text-align:center;">${medals[i] || `#${i+1}`}</div>
        <div style="flex:1;">
          <div style="font-size:0.85rem;font-weight:700;color:#2d1b69;">${s.last_name}, ${s.first_name}</div>
          <div style="font-size:0.73rem;color:#8272b0;">${s.course} · ${s.sitin_count} sit-ins</div>
        </div>
        <div style="background:linear-gradient(135deg,#ede8fc,#d6ccf8);color:#6c3fc7;padding:4px 14px;
                    border-radius:20px;font-weight:800;font-size:0.88rem;border:1px solid #c8b8f8;">${s.points}</div>
      </div>`).join('');
  })
  .catch(() => {});

  // Recent log
  fetch('points.php?action=analytics')
  .then(() => {})
  .catch(() => {});

  // Load recent points_log via a quick fetch
  fetch('points.php?action=recentLog')
  .then(r => r.json())
  .then(data => {
    const el  = document.getElementById('rewardsLog');
    const log = data.log || [];
    if (!el) return;
    if (log.length === 0) {
      el.innerHTML = '<div style="color:#aaa;padding:14px;text-align:center;">No awards yet.</div>';
      return;
    }
    el.innerHTML = log.map(l => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #f0ebff;">
        <div>
          <span style="font-weight:600;color:#2d1b69;">${l.student_id}</span>
          <span style="color:#8272b0;margin-left:6px;font-size:0.78rem;">— ${l.reason}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="color:#6c3fc7;font-weight:700;">+${l.points}</span>
          <span style="color:#b0a0d0;font-size:0.72rem;">${l.awarded_at ? l.awarded_at.slice(0,16) : ''}</span>
        </div>
      </div>`).join('');
  })
  .catch(() => {
    const el = document.getElementById('rewardsLog');
    if (el) el.innerHTML = '<div style="color:#aaa;padding:14px;text-align:center;">Log unavailable.</div>';
  });
};

/* ══════════════════════════════════════════════════════
   STUDENT POINTS DISPLAY (on dashboard)
══════════════════════════════════════════════════════ */
// Refresh student's own points after login
(function patchLoadStudentDashboard() {
  const _orig = window.loadStudentDashboard;
  // We'll add points fetch after the original call
})();

/* ══════════════════════════════════════════════════════
   STUDENT POINTS — fetch live from leaderboard data
══════════════════════════════════════════════════════ */
function refreshStudentPoints() {
  const student = JSON.parse(localStorage.getItem('loggedStudent') || 'null');
  if (!student) return;
  fetch('points.php?action=leaderboard')
  .then(r => r.json())
  .then(data => {
    const me = (data.leaderboard || []).find(s => s.id === student.id);
    if (!me) return;
    const el = document.getElementById('stuPoints');
    if (el) el.textContent = me.points || 0;
    student.points = me.points || 0;
    localStorage.setItem('loggedStudent', JSON.stringify(student));
  })
  .catch(() => {});
}

// Patch loadStudentDashboard to also refresh points
const _origLoadDash = window.loadStudentDashboard;
window.loadStudentDashboard = function() {
  _origLoadDash && _origLoadDash();
  refreshStudentPoints();
};

/* ══════════════════════════════════════════════════════
   STUDENT LEADERBOARD (separate from admin, own element IDs)
══════════════════════════════════════════════════════ */
let _slbSort = 'points';

window.loadStudentLeaderboard = function(sortBy) {
  _slbSort = sortBy || 'points';

  ['points','sitin','hours'].forEach(k => {
    const btn = document.getElementById('slbBtn-' + k);
    if (!btn) return;
    const active = k === _slbSort;
    btn.style.background  = active ? 'linear-gradient(135deg,#7c4fd4,#4a2a9e)' : '#f5f3ff';
    btn.style.color       = active ? '#fff'    : '#6c3fc7';
    btn.style.borderColor = active ? '#7c4fd4' : '#d6ccf8';
  });

  const body = document.getElementById('slbBody');
  if (body) body.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:#aaa;">Loading...</td></tr>';

  fetch('points.php?action=leaderboard')
  .then(r => r.json())
  .then(data => {
    let list = data.leaderboard || [];
    list.sort((a, b) => {
      if (_slbSort === 'sitin')  return parseInt(b.sitin_count)   - parseInt(a.sitin_count);
      if (_slbSort === 'hours')  return parseInt(b.total_minutes) - parseInt(a.total_minutes);
      return parseInt(b.points) - parseInt(a.points);
    });

    // Podium
    const podium = document.getElementById('slbPodium');
    if (podium) {
      const top3   = list.slice(0, 3);
      const medals = ['🥇','🥈','🥉'];
      const heights = ['110px','90px','80px'];
      const bgColors = ['linear-gradient(135deg,#f6d860,#d4a017)','linear-gradient(135deg,#c8d6e5,#95a5a6)','linear-gradient(135deg,#f0a57c,#c87941)'];
      const order = top3.length >= 2 ? [1,0,2] : [0];
      podium.innerHTML = order.filter(i => top3[i]).map(i => {
        const s   = top3[i];
        const val = _slbSort === 'sitin' ? `${s.sitin_count} sit-ins`
                  : _slbSort === 'hours' ? `${Math.floor(s.total_minutes/60)}h`
                  : `${s.points} pts`;
        return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
          <div style="font-size:1.6rem;">${medals[i]}</div>
          <div style="font-size:0.72rem;font-weight:700;color:#2d1b69;text-align:center;max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${s.first_name}<br>${s.last_name}</div>
          <div style="background:${bgColors[i]};border-radius:10px 10px 0 0;width:74px;height:${heights[i]};display:flex;align-items:flex-start;justify-content:center;padding-top:8px;">
            <div style="font-size:0.72rem;font-weight:800;color:#fff;">${val}</div>
          </div>
        </div>`;
      }).join('');
    }

    // Table
    if (!body) return;
    if (list.length === 0) {
      body.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:#aaa;">No data yet.</td></tr>';
      return;
    }
    const medals = ['🥇','🥈','🥉'];
    const student = JSON.parse(localStorage.getItem('loggedStudent') || 'null');
    body.innerHTML = list.map((s, i) => {
      const isMe    = student && student.id === s.id;
      const hours   = Math.floor(s.total_minutes / 60);
      const mins    = parseInt(s.total_minutes) % 60;
      return `<tr style="${i%2===0?'background:#faf8ff;':''}${isMe?'outline:2px solid #c8b8f8;outline-offset:-2px;':''}">
        <td style="padding:11px 16px;">${medals[i]||'#'+(i+1)}</td>
        <td style="padding:11px 16px;font-weight:${isMe?'700':'400'};color:${isMe?'#6c3fc7':'inherit'};">
          ${s.last_name}, ${s.first_name}${isMe?'<span style="background:#ede8fc;color:#6c3fc7;font-size:0.68rem;padding:2px 7px;border-radius:10px;font-weight:700;margin-left:4px;">You</span>':''}
        </td>
        <td style="padding:11px 16px;color:#8272b0;font-size:0.8rem;">${s.course}</td>
        <td style="padding:11px 16px;text-align:center;">${s.sitin_count}</td>
        <td style="padding:11px 16px;text-align:center;color:#6a5a9a;">${hours}h ${mins}m</td>
        <td style="padding:11px 16px;text-align:center;">
          <span style="background:linear-gradient(135deg,#f5f3ff,#ede8fc);color:#6c3fc7;padding:3px 12px;border-radius:20px;font-weight:800;font-size:0.85rem;border:1px solid #d6ccf8;">${s.points}</span>
        </td>
      </tr>`;
    }).join('');

    // My rank card
    const idx     = list.findIndex(s => student && s.id === student.id);
    const rankEl  = document.getElementById('sMyRankCard');
    const rankTxt = document.getElementById('sMyRankText');
    if (rankEl && rankTxt) {
      if (idx === -1) { rankEl.style.display = 'none'; return; }
      const s = list[idx];
      const medals2 = ['🥇','🥈','🥉'];
      const medal = medals2[idx] || `#${idx+1}`;
      rankEl.style.display = 'block';
      rankTxt.textContent  = `${medal} You are ranked ${idx+1} of ${list.length} · ${s.sitin_count} sit-ins · ${Math.floor(s.total_minutes/60)}h · ${s.points} pts`;
    }
  })
  .catch(() => {
    if (body) body.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#e74c3c;padding:30px;">Failed to load. Check XAMPP.</td></tr>';
  });
};
/* ══════════════════════════════════════════════════════
   DARK MODE
══════════════════════════════════════════════════════ */
function applyDarkMode(enabled) {
  document.body.classList.toggle('dark-mode', enabled);
  ['Student', 'Admin'].forEach(function(role) {
    var icon  = document.getElementById('darkIcon'  + role);
    var label = document.getElementById('darkLabel' + role);
    if (icon)  icon.textContent  = enabled ? '☀️' : '🌙';
    if (label) label.textContent = enabled ? 'Light Mode' : 'Dark Mode';
  });
}
 
window.toggleDarkMode = function() {
  var isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('darkMode', isDark ? '0' : '1');
  applyDarkMode(!isDark);
};
 
// Apply saved preference immediately on load
/* ── My Feedback (student side) ── */
window.loadMyFeedback = function() {
  const student = JSON.parse(localStorage.getItem('loggedStudent') || '{}');
  if (!student.id) return;
  const list = document.getElementById('myFeedbackList');
  if (list) list.innerHTML = '<p style="color:#888;text-align:center;padding:20px;">Loading...</p>';

  fetch('feedback.php?action=getAll')
  .then(r => r.json())
  .then(data => {
    const myFb = (data.feedback || []).filter(f => String(f.student_id) === String(student.id));
    if (!list) return;
    if (!myFb.length) {
      list.innerHTML = '<div style="text-align:center;padding:40px;color:#aaa;"><div style="font-size:2.5rem;margin-bottom:8px;">💬</div><div style="font-size:0.88rem;">You have not submitted any feedback yet.</div></div>';
      return;
    }
    const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
    list.innerHTML = myFb.map(f => `
      <div style="background:#faf8ff;border:1px solid #e8e0ff;border-radius:12px;padding:14px 18px;position:relative;overflow:hidden;">
        <div style="position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(to bottom,#7c4fd4,#d4a017);border-radius:12px 0 0 12px;"></div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <div>
            <span style="font-size:0.7rem;font-weight:700;color:#8272b0;letter-spacing:.08em;">${f.sit_id > 0 ? 'SESSION #' + f.sit_id : 'GENERAL FEEDBACK'}</span>
            <div style="color:#f5a623;font-size:1.2rem;letter-spacing:2px;">${stars(parseInt(f.rating))}</div>
          </div>
          <span style="font-size:0.75rem;color:#aaa;">${new Date(f.submitted_at).toLocaleString()}</span>
        </div>
        <p style="margin:0;font-size:0.88rem;color:#333;line-height:1.5;">${f.comment}</p>
      </div>`).join('');
  })
  .catch(() => {
    if (list) list.innerHTML = '<p style="color:#e74c3c;text-align:center;padding:20px;">Failed to load feedback.</p>';
  });
};


/* ══════════════════════════════════════════════════════
   INLINE FEEDBACK (History tab right panel)
══════════════════════════════════════════════════════ */
window.selectSessionForFeedback = function(sitId) {
  // Highlight the selected row
  document.querySelectorAll('#historyBody tr').forEach(tr => {
    tr.style.outline = '';
    tr.style.background = '';
  });
  // Find and highlight the clicked row
  document.querySelectorAll('#historyBody tr').forEach(tr => {
    if (tr.innerHTML.includes('>' + sitId + '<')) {
      tr.style.outline = '2px solid #7c4fd4';
      tr.style.outlineOffset = '-2px';
      tr.style.borderRadius = '6px';
    }
  });

  document.getElementById('inlineFbSitId').value = sitId;
  const label = document.getElementById('inlineFbSessionLabel');
  if (label) label.textContent = '#' + sitId;
  const badge = document.getElementById('inlineFbSession');
  if (badge) badge.style.display = 'block';

  // Clear previous inputs
  document.getElementById('inlineFbComment').value = '';
  // Reset stars
  setInlineRating(0);
  const msg = document.getElementById('inlineFbMsg');
  if (msg) msg.style.display = 'none';

  // Scroll to feedback panel on mobile
  const panel = document.getElementById('inlineFbSession');
  if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

window._inlineRating = 0;

window.setInlineRating = function(val) {
  val = parseInt(val);
  window._inlineRating = val;
  const hidden = document.getElementById('inlineFbRating');
  if (hidden) hidden.value = val;
  // Update star button visuals
  for (let i = 1; i <= 5; i++) {
    const btn = document.getElementById('star' + i);
    if (!btn) continue;
    btn.classList.remove('active', 'hover');
    if (i <= val) btn.classList.add('active');
  }
  const labels = ['1 star','2 stars','3 stars','4 stars','5 stars'];
  const txt = document.getElementById('fbRatingText');
  if (txt) txt.textContent = val > 0 ? ('★ ' + labels[val-1] + ' selected') : '';
};

window.previewStar = function(val) {
  val = parseInt(val);
  const locked = window._inlineRating || 0;
  for (let i = 1; i <= 5; i++) {
    const btn = document.getElementById('star' + i);
    if (!btn) continue;
    btn.classList.remove('active', 'hover');
    if (val > 0) {
      if (i <= val) btn.classList.add('hover');
    } else {
      if (i <= locked) btn.classList.add('active');
    }
  }
};

window.hoverInlineStar = function(val) { previewStar(val); };

window.submitInlineFeedback = function() {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) { showToast('Please log in again.', 'error'); return; }

  const sit_id  = document.getElementById('inlineFbSitId').value || null;
  const rating  = parseInt(document.getElementById('inlineFbRating').value) || window._inlineRating || 0;
  const comment = document.getElementById('inlineFbComment').value.trim();
  const msgEl   = document.getElementById('inlineFbMsg');

  const showMsg = (text, ok) => {
    if (!msgEl) return;
    msgEl.innerHTML = text;
    msgEl.style.display    = 'block';
    msgEl.style.background = ok ? '#e8f8f1' : '#fdecea';
    msgEl.style.color      = ok ? '#1a7a4a' : '#b91c1c';
    msgEl.style.border     = '1px solid ' + (ok ? '#6fcf97' : '#f87171');
    msgEl.style.borderRadius = '8px';
    msgEl.style.padding    = '10px 14px';
    msgEl.style.fontSize   = '0.84rem';
    msgEl.style.fontWeight = '600';
    msgEl.style.marginBottom = '12px';
  };

  if (!rating)  { showMsg('⚠️ Please click a star to give a rating.', false); return; }
  if (!comment) { showMsg('⚠️ Please write a comment before submitting.', false); return; }

  const btn = document.querySelector('button[onclick="submitInlineFeedback()"]');
  if (btn) { btn.disabled = true; btn.innerHTML = '⏳ Submitting...'; }

  fetch('feedback.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'submit', student_id: student.id, sit_id: sit_id || 0, rating, comment })
  })
  .then(res => res.json())
  .then(data => {
    if (btn) { btn.disabled = false; btn.innerHTML = '💬 Submit Feedback'; }
    if (data.success) {
      showMsg('✅ Feedback submitted! The admin can now see your feedback.', true);
      showToast('💬 Feedback sent to admin!', 'success');
      // Reset the form
      document.getElementById('inlineFbComment').value = '';
      document.getElementById('inlineFbSitId').value   = '';
      setInlineRating(0);
      const badge = document.getElementById('inlineFbSession');
      if (badge) badge.style.display = 'none';
      loadStudentHistory();
      loadMyFeedback();
      setTimeout(() => { if (msgEl) msgEl.style.display = 'none'; }, 6000);
    } else {
      showMsg('❌ ' + (data.message || 'Failed to submit. Try again.'), false);
    }
  })
  .catch(err => {
    if (btn) { btn.disabled = false; btn.innerHTML = '💬 Submit Feedback'; }
    showMsg('❌ Cannot reach feedback.php — make sure: 1) XAMPP is running, 2) this file is inside htdocs/loginRegister/, 3) you replaced feedback.php with the new version.', false);
    console.error('Feedback submit error:', err);
  });
};

(function() {
  if (localStorage.getItem('darkMode') === '1') {
    document.body.classList.add('dark-mode');
  }
})();/* ═══════════════════════════════════════════════════════
   ADD THESE FUNCTIONS TO YOUR script.js
   (Replace the old submitReservation, addNotification,
    renderNotifications, markRead, markAllRead,
    pollReservationStatus functions entirely)
   ═══════════════════════════════════════════════════════ */


/* ══════════════════════════════════════════════════════

/* ══════════════════════════════════════════════════════
   NOTIFICATIONS — localStorage-based with types
══════════════════════════════════════════════════════ */

function _notifKey() {
  const s = JSON.parse(localStorage.getItem('loggedStudent'));
  return s ? 'notifs_' + s.id : null;
}

/* Add a notification (object with type, icon, title, body) */
window.addNotification = function (notif) {
  const key = _notifKey();
  if (!key) return;
  const list = JSON.parse(localStorage.getItem(key) || '[]');
  list.unshift({
    id:    Date.now(),
    type:  notif.type  || 'info',
    icon:  notif.icon  || '🔔',
    title: notif.title || 'Notification',
    body:  notif.body  || '',
    read:  false,
    time:  new Date().toISOString()
  });
  // Keep max 50
  if (list.length > 50) list.splice(50);
  localStorage.setItem(key, JSON.stringify(list));
  renderNotifications();
  updateNotifBadge();
};

/* Current filter state */
window._notifFilter = 'all';

window.filterNotifications = function (filter) {
  window._notifFilter = filter;
  // Update tab styles
  ['All', 'Unread', 'Read'].forEach(f => {
    const btn = document.getElementById('nf' + f);
    if (!btn) return;
    const active = filter === f.toLowerCase();
    btn.style.borderBottomColor = active ? '#6c3fc7' : 'transparent';
    btn.style.color             = active ? '#6c3fc7' : '#8272b0';
    btn.style.fontWeight        = active ? '700' : '600';
  });
  renderNotifications();
};

window.renderNotifications = function () {
  const key  = _notifKey();
  const all  = key ? JSON.parse(localStorage.getItem(key) || '[]') : [];

  const filter = window._notifFilter || 'all';
  const list   = filter === 'unread' ? all.filter(n => !n.read)
               : filter === 'read'   ? all.filter(n =>  n.read)
               : all;

  // Update count label
  const unread = all.filter(n => !n.read).length;
  const countEl = document.getElementById('notifCountLabel');
  if (countEl) countEl.textContent = unread > 0 ? `${unread} unread notification${unread > 1 ? 's' : ''}` : 'All caught up!';

  updateNotifBadge(unread);

  const el = document.getElementById('notifList');
  if (!el) return;

  if (list.length === 0) {
    el.innerHTML = `
      <div style="text-align:center;padding:60px 20px;color:#aaa;background:#fff;border-radius:16px;border:1px solid #e0d8ff;">
        <div style="font-size:3rem;margin-bottom:10px;">${filter === 'unread' ? '✅' : '🔕'}</div>
        <div style="font-size:0.9rem;font-weight:600;color:#8272b0;">${filter === 'unread' ? 'No unread notifications' : filter === 'read' ? 'No read notifications' : 'No notifications yet'}</div>
        <div style="font-size:0.8rem;margin-top:4px;">You're all caught up!</div>
      </div>`;
    return;
  }

  el.innerHTML = list.map(n => {
    // Pick icon background color by type
    const bgMap = {
      reservation: '#f0ebff',
      success:     '#e8f8f1',
      alert:       '#fdecea',
      feedback:    '#fff8e1',
      info:        '#e8f4fd'
    };
    const iconBg = bgMap[n.type] || '#f0f0f0';

    return `
      <div class="notif-item-card ${n.read ? '' : 'unread'}" onclick="markRead(${n.id})">
        <div class="notif-icon-wrap" style="background:${iconBg};">${n.icon}</div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
            <div style="font-size:0.88rem;font-weight:${n.read ? '500' : '700'};color:#2d1b69;">${n.title}</div>
            <div style="font-size:0.7rem;color:#b0a0d0;white-space:nowrap;">${timeAgo(n.time)}</div>
          </div>
          <div style="font-size:0.81rem;color:#6a5a9a;margin-top:3px;word-break:break-word;">${n.body}</div>
          ${!n.read ? '<div style="margin-top:6px;display:inline-block;width:7px;height:7px;border-radius:50%;background:#7c4fd4;"></div>' : ''}
        </div>
      </div>`;
  }).join('');
};

function updateNotifBadge(unread) {
  if (unread === undefined) {
    const key  = _notifKey();
    const all  = key ? JSON.parse(localStorage.getItem(key) || '[]') : [];
    unread = all.filter(n => !n.read).length;
  }
  const badge = document.getElementById('notifBadge');
  if (badge) {
    badge.style.display = unread > 0 ? 'block' : 'none';
    badge.textContent   = unread > 9 ? '9+' : unread;
  }
}

window.markRead = function (id) {
  const key  = _notifKey(); if (!key) return;
  const list = JSON.parse(localStorage.getItem(key) || '[]')
    .map(n => n.id === id ? { ...n, read: true } : n);
  localStorage.setItem(key, JSON.stringify(list));
  renderNotifications();
};

window.markAllRead = function () {
  const key  = _notifKey(); if (!key) return;
  const list = JSON.parse(localStorage.getItem(key) || '[]')
    .map(n => ({ ...n, read: true }));
  localStorage.setItem(key, JSON.stringify(list));
  renderNotifications();
  showToast('All notifications marked as read.', 'success');
};

window.clearAllNotifications = function () {
  const key = _notifKey(); if (!key) return;
  if (!confirm('Clear all notifications?')) return;
  localStorage.setItem(key, '[]');
  renderNotifications();
  showToast('Notifications cleared.', 'success');
};


/* ══ Poll for reservation status changes every 30s ══ */
function pollReservationStatus() {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) return;

  fetch(`reservation.php?action=getByStudent&id=${student.id}`)
  .then(res => res.json())
  .then(data => {
    const list     = data.reservations || [];
    const cacheKey = 'resStatus_' + student.id;
    const stored   = JSON.parse(localStorage.getItem(cacheKey) || '{}');

    list.forEach(r => {
      const prev = stored[r.id];
      if (prev && prev !== r.status) {
        const icon = r.status === 'Approved' ? '✅' : r.status === 'Rejected' ? '❌' : '🔄';
        addNotification({
          type:  r.status === 'Approved' ? 'success' : 'alert',
          icon,
          title: `Reservation ${r.status}`,
          body:  `Your reservation for ${r.lab} on ${formatDate(r.date)} was ${r.status}.`
        });
        showToast(`${icon} Reservation for ${r.lab} was ${r.status}!`, r.status === 'Approved' ? 'success' : 'error');
      }
      stored[r.id] = r.status;
    });
    localStorage.setItem(cacheKey, JSON.stringify(stored));
  })
  .catch(() => {});
}


/* ══════════════════════════════════════════════════════
   HELPER: ALSO update showStudentTab to call
   loadMyReservations() when tabReservation opens.
   Replace your existing tabReservation block inside
   showStudentTab with this:

   if (tabId === 'tabReservation') {
     const resIdEl   = document.getElementById('resStudentId');
     const resNameEl = document.getElementById('resStudentName');
     const resSessEl = document.getElementById('resSessions');
     if (resIdEl)   resIdEl.value   = student.id;
     if (resNameEl) resNameEl.value = student.last + ', ' + student.first;
     if (resSessEl) resSessEl.textContent = student.sessions;
     loadMyReservations();
   }

   if (tabId === 'tabNotifications') {
     renderNotifications();
   }
══════════════════════════════════════════════════════ */


/* ══════════════════════════════════════════════════════
   DATE/TIME HELPERS
══════════════════════════════════════════════════════ */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-PH', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  } catch { return dateStr; }
}

function formatTime(timeStr) {
  if (!timeStr) return '—';
  try {
    const [h, m] = timeStr.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hr     = h % 12 || 12;
    return `${hr}:${String(m).padStart(2, '0')} ${period}`;
  } catch { return timeStr; }
}

function formatDateTime(dtStr) {
  if (!dtStr) return '—';
  try {
    return new Date(dtStr).toLocaleString('en-PH', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch { return dtStr; }
}

function timeAgo(isoStr) {
  if (!isoStr) return '';
  const diff = Date.now() - new Date(isoStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}