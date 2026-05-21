/* ═══════════════════════════════════════════════════════
   ADD THESE FUNCTIONS TO YOUR script.js
   (Replace the old submitReservation, addNotification,
    renderNotifications, markRead, markAllRead,
    pollReservationStatus functions entirely)
   ═══════════════════════════════════════════════════════ */


/* ══════════════════════════════════════════════════════
   RESERVATION — submit + load my reservations
══════════════════════════════════════════════════════ */

window.submitReservation = function () {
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
    msgEl.style.display  = 'block';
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

  const today = new Date(); today.setHours(0, 0, 0, 0);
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
      // Clear form
      document.getElementById('resPurpose').value = '';
      document.getElementById('resLab').value     = '';
      document.getElementById('resDate').value    = '';
      document.getElementById('resTime').value    = '';
      if (document.getElementById('resNotes')) document.getElementById('resNotes').value = '';

      // Add notification
      addNotification({
        type: 'reservation',
        icon: '📅',
        title: 'Reservation Submitted',
        body: `Lab ${lab} — ${formatDate(date)} at ${formatTime(time)}. Status: Pending.`
      });

      // Refresh the "My Reservations" list
      loadMyReservations();
    } else {
      showResMsg('❌ ' + (data.message || 'Failed to submit reservation.'), false);
    }
  })
  .catch(() => showResMsg('❌ Connection error. Check XAMPP.', false));
};


/* Load the student's own reservations and render cards */
window.loadMyReservations = function () {
  const student = JSON.parse(localStorage.getItem('loggedStudent'));
  if (!student) return;

  const listEl = document.getElementById('myReservationsList');
  if (!listEl) return;
  listEl.innerHTML = '<div style="text-align:center;padding:30px;color:#aaa;font-size:0.85rem;">Loading...</div>';

  fetch(`reservation.php?action=getByStudent&id=${student.id}`)
  .then(res => res.json())
  .then(data => {
    const list = data.reservations || [];

    if (list.length === 0) {
      listEl.innerHTML = `
        <div style="text-align:center;padding:40px 20px;color:#aaa;">
          <div style="font-size:2.5rem;margin-bottom:8px;">📭</div>
          <div style="font-size:0.88rem;">No reservations yet.</div>
        </div>`;
      return;
    }

    // Check for status changes (for notifications)
    const cacheKey = 'resStatus_' + student.id;
    const stored   = JSON.parse(localStorage.getItem(cacheKey) || '{}');
    list.forEach(r => {
      if (stored[r.id] && stored[r.id] !== r.status) {
        const icon = r.status === 'Approved' ? '✅' : r.status === 'Rejected' ? '❌' : '🔄';
        addNotification({
          type: r.status === 'Approved' ? 'success' : 'alert',
          icon,
          title: `Reservation ${r.status}`,
          body: `Your reservation for ${r.lab} on ${formatDate(r.date)} was ${r.status}.`
        });
      }
      stored[r.id] = r.status;
    });
    localStorage.setItem(cacheKey, JSON.stringify(stored));

    listEl.innerHTML = list.map(r => {
      const statusClass = r.status === 'Approved' ? 'res-approved'
                        : r.status === 'Rejected'  ? 'res-rejected'
                        : 'res-pending';
      const accentColor = r.status === 'Approved' ? '#1a7a4a'
                        : r.status === 'Rejected'  ? '#b91c1c'
                        : '#b7791f';
      const statusIcon  = r.status === 'Approved' ? '✅'
                        : r.status === 'Rejected'  ? '❌'
                        : '⏳';
      return `
        <div class="res-card">
          <div class="res-card-accent" style="background:${accentColor};"></div>
          <div style="padding-left:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
              <div style="font-weight:700;color:#2d1b69;font-size:0.9rem;">${r.lab}
                <span style="font-weight:400;color:#8272b0;font-size:0.82rem;margin-left:6px;">— ${r.purpose}</span>
              </div>
              <span class="res-badge ${statusClass}">${statusIcon} ${r.status}</span>
            </div>
            <div style="display:flex;gap:16px;flex-wrap:wrap;">
              <div style="font-size:0.79rem;color:#7a6bb0;">
                <span style="font-weight:600;color:#4a3880;">📆 Date:</span> ${formatDate(r.date)}
              </div>
              <div style="font-size:0.79rem;color:#7a6bb0;">
                <span style="font-weight:600;color:#4a3880;">⏰ Time:</span> ${formatTime(r.time)}
              </div>
            </div>
            ${r.notes ? `<div style="margin-top:6px;font-size:0.78rem;color:#9a8bd6;font-style:italic;">📝 ${r.notes}</div>` : ''}
            <div style="margin-top:6px;font-size:0.72rem;color:#b0a0d0;">Submitted: ${formatDateTime(r.created_at)}</div>
          </div>
        </div>`;
    }).join('');
  })
  .catch(() => {
    const listEl = document.getElementById('myReservationsList');
    if (listEl) listEl.innerHTML = '<div style="text-align:center;color:#e74c3c;padding:20px;">Failed to load reservations.</div>';
  });
};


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