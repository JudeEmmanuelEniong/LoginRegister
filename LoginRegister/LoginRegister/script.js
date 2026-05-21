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
  if (tabId === 'tabReservation') { loadAdminReservations(); filterReservations('All'); }
  if (tabId === 'tabFeedback')    { loadFeedback(); }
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
let _resFilter = 'All';

function loadAdminReservations() {
  const body = document.getElementById('adminResBody');
  if (body) body.innerHTML = '<tr><td colspan="10" style="text-align:center;color:#888;padding:24px;">Loading...</td></tr>';

  fetch('reservation.php?action=getAll')
  .then(res => res.json())
  .then(data => {
    _allAdminReservations = data.reservations || [];
    updateResSummary();
    renderAdminReservations();
  })
  .catch(() => {
    if (body) body.innerHTML = '<tr><td colspan="10" style="text-align:center;color:#e74c3c;padding:24px;">Failed to load reservations.</td></tr>';
  });
}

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

function renderAdminReservations() {
  const body = document.getElementById('adminResBody');
  if (!body) return;

  const list = _resFilter === 'All'
    ? _allAdminReservations
    : _allAdminReservations.filter(r => r.status === _resFilter);

  if (list.length === 0) {
    body.innerHTML = `<tr><td colspan="10" style="text-align:center;color:#888;padding:30px;">
      No ${_resFilter === 'All' ? '' : _resFilter.toLowerCase()} reservations found.
    </td></tr>`;
    return;
  }

  body.innerHTML = list.map((r, i) => {
    const statusColor  = r.status === 'Approved' ? '#1a7a4a' : r.status === 'Rejected' ? '#b91c1c' : '#b7791f';
    const statusBg     = r.status === 'Approved' ? '#e8f8f1' : r.status === 'Rejected' ? '#fdecea' : '#fff8e1';
    const statusBorder = r.status === 'Approved' ? '#6fcf97' : r.status === 'Rejected' ? '#f87171' : '#f6d860';
    const statusIcon   = r.status === 'Approved' ? '✅'      : r.status === 'Rejected' ? '❌'      : '⏳';

    const actionBtns = r.status === 'Pending'
      ? `<div style="display:flex;gap:6px;">
          <button onclick="approveReservation(${r.id})"
            style="padding:5px 12px;background:linear-gradient(135deg,#1a7a4a,#27ae60);
                   color:#fff;border:none;border-radius:7px;font-size:0.75rem;
                   font-family:'DM Sans',sans-serif;font-weight:700;cursor:pointer;
                   box-shadow:0 2px 8px rgba(26,122,74,0.3);transition:all 0.2s;"
            onmouseover="this.style.transform='translateY(-1px)'"
            onmouseout="this.style.transform='translateY(0)'">✅ Approve</button>
          <button onclick="rejectReservation(${r.id})"
            style="padding:5px 12px;background:linear-gradient(135deg,#b91c1c,#e74c3c);
                   color:#fff;border:none;border-radius:7px;font-size:0.75rem;
                   font-family:'DM Sans',sans-serif;font-weight:700;cursor:pointer;
                   box-shadow:0 2px 8px rgba(185,28,28,0.3);transition:all 0.2s;"
            onmouseover="this.style.transform='translateY(-1px)'"
            onmouseout="this.style.transform='translateY(0)'">❌ Reject</button>
        </div>`
      : `<span style="font-size:0.78rem;color:#aaa;font-style:italic;">No action</span>`;

    return `<tr>
      <td style="color:#8272b0;font-size:0.78rem;">${i + 1}</td>
      <td><strong style="color:#2d1b69;">${r.student_id}</strong></td>
      <td>${r.student_name || '—'}</td>
      <td><span style="background:#f0ebff;color:#6c3fc7;padding:3px 8px;
          border-radius:6px;font-size:0.78rem;font-weight:600;">${r.lab}</span></td>
      <td style="font-size:0.82rem;">${r.purpose}</td>
      <td style="font-size:0.82rem;white-space:nowrap;">${r.date || '—'}</td>
      <td style="font-size:0.82rem;white-space:nowrap;">${formatTimeAdmin(r.time)}</td>
      <td style="font-size:0.78rem;color:#8272b0;max-width:120px;overflow:hidden;
          text-overflow:ellipsis;white-space:nowrap;" title="${r.notes || ''}">${r.notes || '—'}</td>
      <td><span style="padding:4px 10px;border-radius:20px;font-size:0.75rem;font-weight:700;
          background:${statusBg};color:${statusColor};border:1px solid ${statusBorder};">
          ${statusIcon} ${r.status}</span></td>
      <td>${actionBtns}</td>
    </tr>`;
  }).join('');
}

window.filterReservations = function(filter) {
  _resFilter = filter;
  ['All','Pending','Approved','Rejected'].forEach(f => {
    const btn = document.getElementById('rf' + f);
    if (!btn) return;
    const active = filter === f;
    btn.style.background  = active ? 'linear-gradient(135deg,#2d1b69,#4a2a9e)' : '#f0ebff';
    btn.style.color       = active ? '#fff' : '#6c3fc7';
    btn.style.borderColor = active ? '#2d1b69' : '#d6ccf8';
    btn.style.fontWeight  = active ? '700' : '600';
  });
  renderAdminReservations();
};

window.approveReservation = function(id) {
  if (!confirm('Approve this reservation?')) return;
  fetch('reservation.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'approve', id })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) { showToast('✅ Reservation approved!', 'success'); loadAdminReservations(); }
    else              { showToast(data.message || 'Failed to approve.', 'error'); }
  })
  .catch(() => showToast('Connection error.', 'error'));
};

window.rejectReservation = function(id) {
  if (!confirm('Reject this reservation?')) return;
  fetch('reservation.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'reject', id })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) { showToast('❌ Reservation rejected.', 'success'); loadAdminReservations(); }
    else              { showToast(data.message || 'Failed to reject.', 'error'); }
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
  }

  if (tabId === 'tabReservation') {
    const resIdEl   = document.getElementById('resStudentId');
    const resNameEl = document.getElementById('resStudentName');
    const resSessEl = document.getElementById('resSessions');
    if (resIdEl)   resIdEl.value        = student.id;
    if (resNameEl) resNameEl.value      = student.last + ', ' + student.first;
    if (resSessEl) resSessEl.textContent = student.sessions;
    loadMyReservations();
  }

  if (tabId === 'tabNotifications') {
    renderNotifications();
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
  fetch(`sitin.php?action=getByStudent&id=${student.id}`)
  .then(res => res.json())
  .then(data => { window._historyData = data.sitins || []; renderHistoryTable(); })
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
    else             fbCell = `<button onclick="openFeedbackModal(${s.sit_id})"
      style="padding:4px 12px;background:#6c3fc7;color:#fff;border:none;border-radius:8px;
             font-size:0.78rem;cursor:pointer;font-family:'DM Sans',sans-serif;">
      💬 Give Feedback</button>`;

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

  const purpose = document.getElementById('resPurpose').value;
  const lab     = document.getElementById('resLab').value.trim();
  const date    = document.getElementById('resDate').value;
  const time    = document.getElementById('resTime').value;
  const notes   = document.getElementById('resNotes') ? document.getElementById('resNotes').value.trim() : '';
  const msgEl   = document.getElementById('reservationMsg');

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
  if (!lab)     { showResMsg('⚠️ Please enter the laboratory.', false); return; }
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
      lab, purpose, date, time, notes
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
      if (document.getElementById('resNotes')) document.getElementById('resNotes').value = '';
      addNotification({ type:'reservation', icon:'📅', title:'Reservation Submitted', body:`Lab ${lab} — ${date} at ${time}. Status: Pending.` });
      loadMyReservations();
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
  listEl.innerHTML = '<div style="text-align:center;padding:30px;color:#aaa;font-size:0.85rem;">Loading...</div>';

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
      }
      stored[r.id] = r.status;
    });
    localStorage.setItem(cacheKey, JSON.stringify(stored));

    if (list.length === 0) {
      listEl.innerHTML = `<div style="text-align:center;padding:40px 20px;color:#aaa;">
        <div style="font-size:2.5rem;margin-bottom:8px;">📭</div>
        <div style="font-size:0.88rem;">No reservations yet.</div></div>`;
      return;
    }

    listEl.innerHTML = list.map(r => {
      const statusClass = r.status === 'Approved' ? 'res-approved' : r.status === 'Rejected' ? 'res-rejected' : 'res-pending';
      const accentColor = r.status === 'Approved' ? '#1a7a4a' : r.status === 'Rejected' ? '#b91c1c' : '#b7791f';
      const statusIcon  = r.status === 'Approved' ? '✅' : r.status === 'Rejected' ? '❌' : '⏳';
      return `
        <div class="res-card">
          <div class="res-card-accent" style="background:${accentColor};"></div>
          <div style="padding-left:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
              <div style="font-weight:700;color:#2d1b69;font-size:0.9rem;">${r.lab}
                <span style="font-weight:400;color:#8272b0;font-size:0.82rem;margin-left:6px;">— ${r.purpose}</span>
              </div>
              <span class="res-badge ${statusClass}">${statusIcon} ${r.status}</span>
            </div>
            <div style="display:flex;gap:16px;flex-wrap:wrap;">
              <div style="font-size:0.79rem;color:#7a6bb0;"><span style="font-weight:600;color:#4a3880;">📆</span> ${r.date || '—'}</div>
              <div style="font-size:0.79rem;color:#7a6bb0;"><span style="font-weight:600;color:#4a3880;">⏰</span> ${formatTimeAdmin(r.time)}</div>
            </div>
            ${r.notes ? `<div style="margin-top:6px;font-size:0.78rem;color:#9a8bd6;font-style:italic;">📝 ${r.notes}</div>` : ''}
            <div style="margin-top:6px;font-size:0.72rem;color:#b0a0d0;">Submitted: ${r.created_at || '—'}</div>
          </div>
        </div>`;
    }).join('');
  })
  .catch(() => {
    if (listEl) listEl.innerHTML = '<div style="text-align:center;color:#e74c3c;padding:20px;">Failed to load reservations.</div>';
  });
};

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