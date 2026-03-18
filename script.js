/* ============================================
   MedNexus — Core JavaScript
   ============================================ */

// ---- Particle Background ----
class ParticleField {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.mouse = { x: null, y: null };
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    this.init();
    this.animate();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  init() {
    const count = Math.min(80, Math.floor((window.innerWidth * window.innerHeight) / 15000));
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.5 + 0.1,
        color: ['#06b6d4', '#6366f1', '#f59e0b', '#818cf8', '#22d3ee'][Math.floor(Math.random() * 5)]
      });
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > this.canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > this.canvas.height) p.vy *= -1;

      // Mouse interaction
      if (this.mouse.x !== null) {
        const dx = this.mouse.x - p.x;
        const dy = this.mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          p.x -= dx * 0.01;
          p.y -= dy * 0.01;
        }
      }

      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.opacity;
      this.ctx.fill();

      // Draw connections
      for (let j = i + 1; j < this.particles.length; j++) {
        const p2 = this.particles[j];
        const dx = p.x - p2.x;
        const dy = p.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          this.ctx.beginPath();
          this.ctx.moveTo(p.x, p.y);
          this.ctx.lineTo(p2.x, p2.y);
          this.ctx.strokeStyle = p.color;
          this.ctx.globalAlpha = (1 - dist / 120) * 0.15;
          this.ctx.lineWidth = 0.5;
          this.ctx.stroke();
        }
      }
    }
    this.ctx.globalAlpha = 1;
    requestAnimationFrame(() => this.animate());
  }
}

// ---- Navbar Scroll Effect ----
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
  });
}

// ---- Toast Notification ----
function showToast(message, icon = '✓') {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span style="font-size:18px">${icon}</span> ${message}`;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ---- Login Form Handler ----
function initLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const role = form.dataset.role;
    const email = form.querySelector('input[type="email"], input[type="text"]').value;
    const password = form.querySelector('input[type="password"]').value;

    if (!email || !password) {
      showToast('Please fill in all fields', '⚠️');
      return;
    }

    // Button animation
    const btn = form.querySelector('.login-submit');
    btn.innerHTML = '<span class="spinner"></span> Signing in...';
    btn.disabled = true;

    setTimeout(() => {
      // Store role for dashboard
      localStorage.setItem('mednexus_role', role);
      localStorage.setItem('mednexus_user', email);
      showToast(`Welcome back! Redirecting...`, '🎉');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 800);
    }, 1200);
  });
}

// ---- Dashboard Init ----
function initDashboard() {
  const dashMain = document.querySelector('.dash-main');
  if (!dashMain) return;

  const role = localStorage.getItem('mednexus_role') || 'patient';
  const user = localStorage.getItem('mednexus_user') || 'user@mednexus.com';

  // Set theme class
  document.body.classList.add(`theme-${role}`);

  // Update sidebar avatar and user info
  const avatarEl = document.querySelector('.sidebar-avatar');
  const nameEl = document.querySelector('.sidebar-user-info .name');
  const roleLabel = document.querySelector('.sidebar-user-info .role-label');

  if (avatarEl) {
    const colors = { patient: '#06b6d4', doctor: '#6366f1', admin: '#f59e0b' };
    avatarEl.style.background = colors[role] || '#6366f1';
    avatarEl.textContent = user.charAt(0).toUpperCase();
  }
  if (nameEl) nameEl.textContent = user.split('@')[0];
  if (roleLabel) roleLabel.textContent = role.charAt(0).toUpperCase() + role.slice(1);

  // Render role-specific content
  renderDashboardContent(role);

  // Default to dashboard view
  navigateTo('dashboard', false);

  // Set date
  const dateBadge = document.querySelector('.date-badge');
  if (dateBadge) {
    const now = new Date();
    dateBadge.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  }
}

function renderDashboardContent(role) {
  const statsContainer = document.getElementById('statCards');
  const tableContainer = document.getElementById('dataTable');
  const activityContainer = document.getElementById('activityList');
  const greeting = document.getElementById('dashGreeting');

  if (!statsContainer) return;

  const configs = {
    patient: {
      greeting: 'Welcome back, Patient',
      color: '#06b6d4',
      stats: [
        { icon: '📅', label: 'Upcoming Appointments', value: '3', change: '+1 this week', up: true, bg: 'rgba(6,182,212,0.1)' },
        { icon: '💊', label: 'Active Prescriptions', value: '5', change: '2 refills due', up: false, bg: 'rgba(34,211,238,0.1)' },
        { icon: '🧪', label: 'Lab Reports', value: '12', change: '+2 new results', up: true, bg: 'rgba(20,184,166,0.1)' },
        { icon: '💳', label: 'Outstanding Bills', value: '$240', change: 'Due in 5 days', up: false, bg: 'rgba(252,211,77,0.1)' }
      ],
      tableTitle: '📅 Upcoming Appointments',
      tableHeaders: ['Doctor', 'Specialty', 'Date', 'Time', 'Status'],
      tableRows: [
        ['Dr. Sarah Wilson', 'Cardiology', 'Mar 20, 2026', '10:30 AM', 'confirmed'],
        ['Dr. Raj Patel', 'Dermatology', 'Mar 22, 2026', '2:00 PM', 'pending'],
        ['Dr. Emily Chen', 'General Medicine', 'Mar 25, 2026', '9:00 AM', 'confirmed'],
        ['Dr. James Brown', 'Orthopedics', 'Mar 28, 2026', '11:30 AM', 'pending']
      ],
      activities: [
        { color: '#22c55e', text: 'Lab report uploaded — Complete Blood Count', time: '2 hours ago' },
        { color: '#06b6d4', text: 'Prescription renewed by Dr. Wilson', time: '5 hours ago' },
        { color: '#f59e0b', text: 'Appointment reminder: Cardiology tomorrow', time: '1 day ago' },
        { color: '#818cf8', text: 'Insurance claim processed — $150', time: '2 days ago' }
      ]
    },
    doctor: {
      greeting: 'Welcome back, Doctor',
      color: '#6366f1',
      stats: [
        { icon: '👥', label: "Today's Patients", value: '14', change: '+3 from yesterday', up: true, bg: 'rgba(99,102,241,0.1)' },
        { icon: '📋', label: 'Pending Reviews', value: '8', change: '2 urgent', up: false, bg: 'rgba(129,140,248,0.1)' },
        { icon: '🏥', label: 'Surgeries This Week', value: '3', change: 'Next: Tomorrow', up: true, bg: 'rgba(139,92,246,0.1)' },
        { icon: '⭐', label: 'Patient Rating', value: '4.9', change: '+0.1 this month', up: true, bg: 'rgba(251,191,36,0.1)' }
      ],
      tableTitle: '📋 Patient Queue',
      tableHeaders: ['Patient', 'Condition', 'Appointment', 'Priority', 'Status'],
      tableRows: [
        ['Alice Johnson', 'Follow-up Checkup', '10:00 AM', 'Normal', 'confirmed'],
        ['Bob Smith', 'Chest Pain', '10:45 AM', 'Urgent', 'confirmed'],
        ['Carol Davis', 'Blood Pressure Review', '11:30 AM', 'Normal', 'pending'],
        ['David Lee', 'Post-Surgery Check', '1:00 PM', 'High', 'confirmed']
      ],
      activities: [
        { color: '#22c55e', text: 'Lab results received for Alice Johnson', time: '30 min ago' },
        { color: '#6366f1', text: 'Surgery schedule updated for March 20', time: '1 hour ago' },
        { color: '#f59e0b', text: 'New referral: Bob Smith from Dr. Patel', time: '3 hours ago' },
        { color: '#ef4444', text: 'Critical lab alert: Carol Davis — flagged', time: '5 hours ago' }
      ]
    },
    admin: {
      greeting: 'Welcome back, Admin',
      color: '#f59e0b',
      stats: [
        { icon: '🏥', label: 'Total Patients', value: '2,847', change: '+124 this month', up: true, bg: 'rgba(245,158,11,0.1)' },
        { icon: '👨‍⚕️', label: 'Active Doctors', value: '86', change: '+4 new hires', up: true, bg: 'rgba(251,191,36,0.1)' },
        { icon: '💰', label: 'Monthly Revenue', value: '$1.2M', change: '+12% vs last month', up: true, bg: 'rgba(34,197,94,0.1)' },
        { icon: '🛏️', label: 'Bed Occupancy', value: '78%', change: '22 beds available', up: false, bg: 'rgba(239,68,68,0.1)' }
      ],
      tableTitle: '🏥 Department Overview',
      tableHeaders: ['Department', 'Head Doctor', 'Patients', 'Staff', 'Status'],
      tableRows: [
        ['Cardiology', 'Dr. Sarah Wilson', '342', '24', 'confirmed'],
        ['Orthopedics', 'Dr. James Brown', '289', '18', 'confirmed'],
        ['Neurology', 'Dr. Emily Chen', '198', '15', 'pending'],
        ['Emergency', 'Dr. Raj Patel', '456', '32', 'confirmed']
      ],
      activities: [
        { color: '#22c55e', text: 'New doctor onboarded: Dr. Lisa Park', time: '1 hour ago' },
        { color: '#f59e0b', text: 'Maintenance scheduled: MRI Machine B2', time: '3 hours ago' },
        { color: '#6366f1', text: 'Budget approval received for Q2', time: '6 hours ago' },
        { color: '#ef4444', text: 'Staff shortage alert: Emergency ward', time: '1 day ago' }
      ]
    }
  };

  const config = configs[role] || configs.patient;

  if (greeting) greeting.textContent = config.greeting;

  // Render stat cards
  statsContainer.innerHTML = config.stats.map((s, i) => `
    <div class="stat-card animate-in" style="animation-delay: ${i * 0.1}s">
      <div class="stat-icon" style="background: ${s.bg}">${s.icon}</div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-label">${s.label}</div>
      <div class="stat-change ${s.up ? 'up' : 'down'}">${s.up ? '↑' : '↓'} ${s.change}</div>
    </div>
  `).join('');

  // Render table
  if (tableContainer) {
    const tableCard = tableContainer.closest('.dash-card');
    if (tableCard) {
      const titleEl = tableCard.querySelector('h3');
      if (titleEl) titleEl.innerHTML = config.tableTitle;
    }
    tableContainer.innerHTML = `
      <thead>
        <tr>${config.tableHeaders.map(h => `<th>${h}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${config.tableRows.map((row, i) => `
          <tr class="animate-in" style="animation-delay: ${(i + 4) * 0.1}s">
            ${row.map((cell, ci) => `<td>${ci === row.length - 1 ? `<span class="status-badge ${cell}">${cell.charAt(0).toUpperCase() + cell.slice(1)}</span>` : cell}</td>`).join('')}
          </tr>
        `).join('')}
      </tbody>
    `;
  }

  // Render activity
  if (activityContainer) {
    activityContainer.innerHTML = config.activities.map((a, i) => `
      <li class="activity-item animate-in" style="animation-delay: ${(i + 4) * 0.1}s">
        <div class="activity-dot" style="background: ${a.color}"></div>
        <div class="activity-content">
          <p>${a.text}</p>
          <span class="time">${a.time}</span>
        </div>
      </li>
    `).join('');
  }
}

// ---- Logout ----
function logout() {
  localStorage.removeItem('mednexus_role');
  localStorage.removeItem('mednexus_user');
  showToast('Logged out successfully', '👋');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 800);
}

/* ============================================
   TOKEN SYSTEM — QR + Live Alerts
   ============================================ */

// ---- Token Manager ----
class TokenManager {
  constructor() {
    this.STORAGE_KEY = 'mednexus_token_queue';
    this.MY_TOKEN_KEY = 'mednexus_my_token';
    this.SERVED_KEY = 'mednexus_served_today';
    this.CHECKINS_KEY = 'mednexus_recent_checkins';
  }

  getQueue() {
    try {
      return JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || [];
    } catch { return []; }
  }

  saveQueue(queue) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(queue));
  }

  getMyToken() {
    try {
      return JSON.parse(localStorage.getItem(this.MY_TOKEN_KEY));
    } catch { return null; }
  }

  saveMyToken(token) {
    if (token) {
      localStorage.setItem(this.MY_TOKEN_KEY, JSON.stringify(token));
    } else {
      localStorage.removeItem(this.MY_TOKEN_KEY);
    }
  }

  getServedToday() {
    return parseInt(localStorage.getItem(this.SERVED_KEY) || '0');
  }

  incrementServed() {
    localStorage.setItem(this.SERVED_KEY, this.getServedToday() + 1);
  }

  getRecentCheckins() {
    try {
      return JSON.parse(localStorage.getItem(this.CHECKINS_KEY)) || [];
    } catch { return []; }
  }

  addRecentCheckin(entry) {
    const list = this.getRecentCheckins();
    list.unshift(entry);
    if (list.length > 10) list.pop();
    localStorage.setItem(this.CHECKINS_KEY, JSON.stringify(list));
  }

  generateTokenNumber() {
    const queue = this.getQueue();
    const maxNum = queue.reduce((max, t) => {
      const num = parseInt(t.tokenNumber.replace('MN-', ''));
      return num > max ? num : max;
    }, 0);
    const next = maxNum + 1;
    return 'MN-' + String(next).padStart(3, '0');
  }

  addToken(patientName, department, doctor) {
    const queue = this.getQueue();
    const tokenNumber = this.generateTokenNumber();
    const token = {
      tokenNumber,
      patientName,
      department,
      doctor,
      status: 'waiting', // waiting, checked-in, serving, done
      createdAt: new Date().toISOString(),
      checkedInAt: null
    };
    queue.push(token);
    this.saveQueue(queue);
    return token;
  }

  checkInToken(tokenNumber) {
    const queue = this.getQueue();
    const token = queue.find(t => t.tokenNumber === tokenNumber);
    if (token && token.status === 'waiting') {
      token.status = 'checked-in';
      token.checkedInAt = new Date().toISOString();
      this.saveQueue(queue);
      this.addRecentCheckin({
        tokenNumber: token.tokenNumber,
        patientName: token.patientName,
        time: new Date().toLocaleTimeString()
      });
      return token;
    }
    return null;
  }

  callNext() {
    const queue = this.getQueue();
    // Set current serving to done
    const serving = queue.find(t => t.status === 'serving');
    if (serving) {
      serving.status = 'done';
      this.incrementServed();
    }
    // Find next checked-in, or next waiting
    let next = queue.find(t => t.status === 'checked-in');
    if (!next) next = queue.find(t => t.status === 'waiting');
    if (next) {
      next.status = 'serving';
      this.saveQueue(queue);
      return next;
    }
    this.saveQueue(queue);
    return null;
  }

  getCurrentServing() {
    return this.getQueue().find(t => t.status === 'serving') || null;
  }

  getWaitingQueue() {
    return this.getQueue().filter(t => t.status === 'waiting' || t.status === 'checked-in');
  }

  getPositionOf(tokenNumber) {
    const waiting = this.getWaitingQueue();
    const idx = waiting.findIndex(t => t.tokenNumber === tokenNumber);
    return idx >= 0 ? idx + 1 : -1;
  }

  findToken(tokenNumber) {
    return this.getQueue().find(t => t.tokenNumber === tokenNumber) || null;
  }
}

const tokenMgr = new TokenManager();

// ---- Audio Alert (Web Audio API chime) ----
function playChime(type = 'info') {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.frequency.setValueAtTime(523, ctx.currentTime);
      osc.frequency.setValueAtTime(659, ctx.currentTime + 0.15);
      osc.frequency.setValueAtTime(784, ctx.currentTime + 0.3);
    } else if (type === 'alert') {
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.2);
    } else {
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(554, ctx.currentTime + 0.2);
    }

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
  } catch (e) { /* Audio not supported */ }
}

// ---- Live Alert Banner ----
function showLiveAlert(message, type = 'info') {
  let banner = document.getElementById('liveAlertBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'liveAlertBanner';
    banner.className = 'live-alert-banner';
    document.body.appendChild(banner);
  }
  const icons = { info: '📢', success: '✅', alert: '🔔', urgent: '🚨' };
  banner.innerHTML = `<span class="lab-icon">${icons[type] || '📢'}</span> ${message}`;
  banner.className = `live-alert-banner ${type} show`;
  playChime(type);

  // Browser Notification
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('MedNexus Token Alert', { body: message, icon: '🏥' });
  }

  setTimeout(() => banner.classList.remove('show'), 5000);
}

// Request notification permission on load
function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

// ---- Generate Token (Patient Dashboard) ----
function generateNewToken() {
  const departments = ['Cardiology', 'Dermatology', 'General Medicine', 'Orthopedics', 'Neurology', 'Pediatrics'];
  const doctors = ['Dr. Sarah Wilson', 'Dr. Raj Patel', 'Dr. Emily Chen', 'Dr. James Brown', 'Dr. Lisa Park', 'Dr. Alan Kumar'];
  const deptIdx = Math.floor(Math.random() * departments.length);

  const user = localStorage.getItem('mednexus_user') || 'Patient';
  const patientName = user.split('@')[0];
  const token = tokenMgr.addToken(patientName, departments[deptIdx], doctors[deptIdx]);
  tokenMgr.saveMyToken(token);

  showToast(`Token ${token.tokenNumber} generated!`, '🎫');
  playChime('success');
  renderMyToken();
}

// ---- Dashboard Navigation & Rendering ----
function navigateTo(sectionId, updateHistory = true) {
  // 1. Hide all main content areas (dash-grid, statCards, all section-pages, tokenSection)
  const dashGrid = document.querySelector('.dash-grid');
  const statCards = document.querySelector('.stat-cards');
  const tokenSection = document.getElementById('tokenSection');
  const allSections = document.querySelectorAll('.section-page');

  if (dashGrid) dashGrid.style.display = 'none';
  if (statCards) statCards.style.display = 'none';
  if (tokenSection) tokenSection.style.display = 'none';
  allSections.forEach(sec => sec.style.display = 'none');

  // 2. Remove active class from all sidebar links
  document.querySelectorAll('.sidebar-nav a').forEach(a => {
    a.classList.remove('active');
    a.style.borderLeft = 'none';
  });

  // 3. Highlight the clicked sidebar link
  const targetNav = document.getElementById(`nav-${sectionId}`);
  if (targetNav) {
    targetNav.classList.add('active');
    const role = localStorage.getItem('mednexus_role') || 'patient';
    const colors = { patient: 'var(--patient-primary)', doctor: 'var(--doctor-primary)', admin: 'var(--admin-primary)' };
    targetNav.style.borderLeft = `3px solid ${colors[role] || '#6366f1'}`;
  }

  // 4. Show the target content
  if (sectionId === 'dashboard') {
    if (dashGrid) dashGrid.style.display = '';
    if (statCards) statCards.style.display = '';
  } else if (sectionId === 'my-token') {
    // Left for token-queue compatibility, though button is removed from sidebar
    if (tokenSection) tokenSection.style.display = 'block';
    renderMyToken();
    renderDashQueue();
    const role = localStorage.getItem('mednexus_role') || 'patient';
    const queueCard = document.getElementById('tokenQueueCard');
    if (queueCard && (role === 'doctor' || role === 'admin')) {
      queueCard.style.display = 'block';
    }
  } else {
    // It's one of the new custom sections
    const targetSection = document.getElementById(`section-${sectionId}`);
    if (targetSection) {
      targetSection.style.display = 'block';
      // Call render function for this section
      const renderFn = window[`render${sectionId.charAt(0).toUpperCase() + sectionId.slice(1)}`];
      if (typeof renderFn === 'function') {
        const role = localStorage.getItem('mednexus_role') || 'patient';
        renderFn(role);
      }
    }
  }
}

// ---- Filter Pills UI Logic ----
function filterPill(btn) {
  const container = btn.parentElement;
  container.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  // Trigger re-render of current section if needed
  const filterVal = btn.textContent.toLowerCase();
  showToast(`Filtering by: ${btn.textContent}`, '🔍');
}

// ==== Section Render Functions ====
function renderAppointments(role) {
  const table = document.getElementById('appointmentsTable');
  if (!table) return;
  table.innerHTML = `
    <thead>
      <tr><th>Date</th><th>Provider/Patient</th><th>Type</th><th>Status</th><th>Action</th></tr>
    </thead>
    <tbody>
      <tr class="animate-in" style="animation-delay: 0.1s">
        <td>Mar 20, 2026</td><td>Dr. Sarah Wilson</td><td>Cardiology</td><td><span class="status-badge upcoming">Upcoming</span></td>
        <td><button class="action-btn-small" onclick="showToast('Reschedule requested','📅')">Reschedule</button></td>
      </tr>
      <tr class="animate-in" style="animation-delay: 0.2s">
        <td>Mar 22, 2026</td><td>Dr. Raj Patel</td><td>Dermatology</td><td><span class="status-badge pending">Pending</span></td>
        <td><button class="action-btn-small" onclick="showToast('Cancellation requested','❌')">Cancel</button></td>
      </tr>
      <tr class="animate-in" style="animation-delay: 0.3s">
        <td>Mar 15, 2026</td><td>Dr. Emily Chen</td><td>General</td><td><span class="status-badge confirmed">Completed</span></td>
        <td><button class="action-btn-small" onclick="showToast('Loading notes...','📝')">Notes</button></td>
      </tr>
    </tbody>
  `;
}

function filterPatients(query) {
  // Demo local search filter
  const items = document.querySelectorAll('.patient-card');
  items.forEach(item => {
    const text = item.textContent.toLowerCase();
    item.style.display = text.includes(query.toLowerCase()) ? 'flex' : 'none';
  });
}

function renderPatients(role) {
  const grid = document.getElementById('patientsGrid');
  if (!grid) return;
  const patients = [
    { name: 'Alice Johnson', dob: 'May 12, 1985', condition: 'Hypertension', lastVisit: '1 week ago' },
    { name: 'Bob Smith', dob: 'Aug 24, 1978', condition: 'Diabetes Type 2', lastVisit: '2 days ago' },
    { name: 'Carol Davis', dob: 'Jan 10, 1992', condition: 'Asthma', lastVisit: '1 month ago' },
    { name: 'David Lee', dob: 'Nov 05, 1966', condition: 'Arthritis', lastVisit: '3 weeks ago' }
  ];
  grid.innerHTML = patients.map((p, i) => `
    <div class="patient-card animate-in" style="animation-delay: ${i*0.1}s">
      <div class="pc-avatar">${p.name.charAt(0)}</div>
      <div class="pc-info">
        <h4>${p.name}</h4>
        <p>DOB: ${p.dob}</p>
        <p>Condition: ${p.condition}</p>
        <p class="last-visit">Last Visit: ${p.lastVisit}</p>
      </div>
      <button class="pc-action action-btn-small" onclick="showToast('Opening ${p.name}\\s file','📂')">View</button>
    </div>
  `).join('');
}

function renderRecords(role) {
  const list = document.getElementById('recordsList');
  if (!list) return;
  const records = [
    { title: 'Complete Blood Count (CBC)', date: 'Mar 18, 2026', type: 'Lab Report', icon: '🧪' },
    { title: 'Chest X-Ray Results', date: 'Feb 28, 2026', type: 'Imaging', icon: '🩻' },
    { title: 'Dermatology Consultation Notes', date: 'Jan 15, 2026', type: 'Clinical Note', icon: '📝' },
    { title: 'Discharge Summary - Appendectomy', date: 'Nov 10, 2025', type: 'Discharge', icon: '🏥' }
  ];
  list.innerHTML = records.map((r, i) => `
    <div class="record-item animate-in" style="animation-delay: ${i*0.1}s">
      <div class="ri-icon">${r.icon}</div>
      <div class="ri-content">
        <h4>${r.title}</h4>
        <p>${r.type} • ${r.date}</p>
      </div>
      <div class="ri-actions">
        <button class="action-btn-small" onclick="showToast('Downloading ${r.title}','⬇️')">⬇️ Download</button>
        <button class="action-btn-small secondary" onclick="showToast('Viewing ${r.title}','👁️')">👁️ View</button>
      </div>
    </div>
  `).join('');
}

function renderPrescriptions(role) {
  const list = document.getElementById('prescriptionsList');
  if (!list) return;
  const pList = [
    { med: 'Lisinopril 10mg', instructions: 'Take 1 tablet daily', status: 'Active', refills: 2 },
    { med: 'Metformin 500mg', instructions: 'Take 1 tablet twice daily with food', status: 'Refill Due', refills: 0 },
    { med: 'Amoxicillin 250mg', instructions: 'Take 1 capsule every 8 hours for 7 days', status: 'Completed', refills: 0 }
  ];
  list.innerHTML = pList.map((p, i) => `
    <div class="prescription-card animate-in" style="animation-delay: ${i*0.1}s">
      <div class="rx-header">
        <h4>💊 ${p.med}</h4>
        <span class="status-badge ${p.status === 'Completed' ? 'confirmed' : p.status === 'Refill Due' ? 'pending' : 'upcoming'}">${p.status}</span>
      </div>
      <p class="rx-inst">${p.instructions}</p>
      <p class="rx-refills">Refills Remaining: ${p.refills}</p>
      ${p.refills > 0 ? `<button class="action-btn-small mt-2" onclick="showToast('Refill requested for ${p.med}','🔄')">Request Refill</button>` : ''}
    </div>
  `).join('');
}

function renderBilling(role) {
  const summary = document.getElementById('billingSummary');
  const table = document.getElementById('billingTable');
  
  if (summary) {
    summary.innerHTML = `
      <div class="bill-stat-card animate-in">
        <p>Total Balance</p>
        <h3>$240.00</h3>
      </div>
      <div class="bill-stat-card animate-in" style="animation-delay:0.1s">
        <p>Next Payment Due</p>
        <h3>Mar 25, 2026</h3>
      </div>
    `;
  }
  
  if (table) {
    table.innerHTML = `
      <thead>
        <tr><th>Invoice #</th><th>Date</th><th>Amount</th><th>Status</th><th>Action</th></tr>
      </thead>
      <tbody>
        <tr class="animate-in" style="animation-delay: 0.2s">
          <td>INV-2026-041</td><td>Mar 15, 2026</td><td>$150.00</td><td><span class="status-badge pending">Unpaid</span></td>
          <td><button class="action-btn-small" onclick="showToast('Redirecting to payment...','💳')">Pay Now</button></td>
        </tr>
        <tr class="animate-in" style="animation-delay: 0.3s">
          <td>INV-2026-032</td><td>Feb 10, 2026</td><td>$90.00</td><td><span class="status-badge pending">Unpaid</span></td>
          <td><button class="action-btn-small" onclick="showToast('Redirecting to payment...','💳')">Pay Now</button></td>
        </tr>
        <tr class="animate-in" style="animation-delay: 0.4s">
          <td>INV-2026-015</td><td>Jan 05, 2026</td><td>$320.00</td><td><span class="status-badge confirmed">Paid</span></td>
          <td><button class="action-btn-small secondary" onclick="showToast('Downloading receipt','⬇️')">Receipt</button></td>
        </tr>
      </tbody>
    `;
  }
}

function renderReports(role) {
  const stats = document.getElementById('reportsStats');
  const grid = document.getElementById('reportsGrid');
  
  if (stats) {
    stats.innerHTML = `
      <div class="report-stat bg-patient">
        <h4>Vitals Health Score</h4>
        <div class="rs-val">92/100</div>
      </div>
      <div class="report-stat bg-doctor">
        <h4>Activity Tracking</h4>
        <div class="rs-val">+14%</div>
      </div>
      <div class="report-stat bg-admin">
        <h4>Sleep Quality</h4>
        <div class="rs-val">Excellent</div>
      </div>
    `;
  }
  
  if (grid) {
    grid.innerHTML = `
      <div class="dash-card full-width text-center" style="padding:40px;">
        <span style="font-size:48px;">📊</span>
        <h3 style="margin:16px 0;">Interactive Charts</h3>
        <p style="color:var(--text-secondary)">Metrics visualization dashboard will be connected to the analytics database in the next release.</p>
      </div>
    `;
  }
}

function renderSettings(role) {
  const grid = document.getElementById('settingsGrid');
  if (!grid) return;
  grid.innerHTML = `
    <div class="dash-card settings-card">
      <h3>Profile Basics</h3>
      <div class="form-group"><label>Full Name</label><input type="text" value="Alice Johnson"></div>
      <div class="form-group"><label>Email</label><input type="email" value="alice@example.com"></div>
      <button class="action-btn-small" onclick="showToast('Profile saved','✅')">Save Changes</button>
    </div>
    <div class="dash-card settings-card">
      <h3>Notifications</h3>
      <div class="form-options">
        <label><input type="checkbox" checked> Email alerts</label>
      </div>
      <div class="form-options">
        <label><input type="checkbox" checked> SMS reminders</label>
      </div>
      <div class="form-options">
        <label><input type="checkbox"> Marketing updates</label>
      </div>
    </div>
  `;
}

// ---- Render Patient's Own Token ----
function renderMyToken() {
  const emptyState = document.getElementById('tokenEmptyState');
  const activeState = document.getElementById('tokenActive');
  const generateBtn = document.getElementById('generateTokenBtn');
  if (!emptyState || !activeState) return;

  const myToken = tokenMgr.getMyToken();
  if (!myToken || myToken.status === 'done') {
    emptyState.style.display = 'block';
    activeState.style.display = 'none';
    if (generateBtn) generateBtn.style.display = 'inline-flex';
    return;
  }

  emptyState.style.display = 'none';
  activeState.style.display = 'block';
  if (generateBtn) generateBtn.style.display = 'none';

  // Update token info
  const numEl = document.getElementById('myTokenNumber');
  const statusEl = document.getElementById('myTokenStatus');
  const deptEl = document.getElementById('myTokenDept');
  const doctorEl = document.getElementById('myTokenDoctor');
  const posEl = document.getElementById('myTokenPosition');
  const waitEl = document.getElementById('myTokenWait');

  if (numEl) numEl.textContent = myToken.tokenNumber;
  if (statusEl) {
    const statusMap = { 'waiting': 'Waiting', 'checked-in': 'Checked In', 'serving': '🟢 Now Serving!' };
    statusEl.textContent = statusMap[myToken.status] || myToken.status;
    statusEl.className = `token-status-label status-${myToken.status}`;
  }
  if (deptEl) deptEl.textContent = myToken.department;
  if (doctorEl) doctorEl.textContent = myToken.doctor;

  const pos = tokenMgr.getPositionOf(myToken.tokenNumber);
  if (posEl) posEl.textContent = pos > 0 ? `#${pos}` : 'Now!';
  if (waitEl) waitEl.textContent = pos > 0 ? `~${pos * 8} min` : 'Your turn!';

  // QR Code
  const qrContainer = document.getElementById('tokenQRCode');
  if (qrContainer && typeof QRCode !== 'undefined') {
    qrContainer.innerHTML = '';
    const qrData = JSON.stringify({
      token: myToken.tokenNumber,
      patient: myToken.patientName,
      dept: myToken.department,
      doctor: myToken.doctor
    });
    new QRCode(qrContainer, {
      text: qrData,
      width: 180,
      height: 180,
      colorDark: '#06b6d4',
      colorLight: '#0a0e1a',
      correctLevel: QRCode.CorrectLevel.M
    });
  }
}

// ---- Render Dashboard Queue (Doctor/Admin) ----
function renderDashQueue() {
  const container = document.getElementById('dashQueueList');
  if (!container) return;

  const queue = tokenMgr.getWaitingQueue();
  if (queue.length === 0) {
    container.innerHTML = '<div class="tq-empty-state">No patients in queue</div>';
    return;
  }

  container.innerHTML = queue.map((t, i) => `
    <div class="dq-item animate-in" style="animation-delay: ${i * 0.05}s">
      <div class="dq-token">${t.tokenNumber}</div>
      <div class="dq-info">
        <div class="dq-name">${t.patientName}</div>
        <div class="dq-dept">${t.department} • ${t.doctor}</div>
      </div>
      <span class="status-badge ${t.status}">${t.status === 'checked-in' ? 'Checked In' : 'Waiting'}</span>
    </div>
  `).join('');
}

// ---- Call Next Patient (Doctor/Admin) ----
function callNextPatient() {
  const next = tokenMgr.callNext();
  if (next) {
    showToast(`Now serving ${next.tokenNumber} — ${next.patientName}`, '📢');
    showLiveAlert(`Now serving token ${next.tokenNumber} — ${next.patientName}`, 'alert');
    playChime('alert');
    renderDashQueue();
  } else {
    showToast('No more patients in queue', 'ℹ️');
  }
}

// ---- QR Scanner Functions ----
let html5QrCode = null;
let currentScannedToken = null;

function startQRScanner() {
  const startBtn = document.getElementById('startScanBtn');
  const stopBtn = document.getElementById('stopScanBtn');
  const overlay = document.getElementById('scannerOverlay');

  if (typeof Html5Qrcode === 'undefined') {
    showToast('QR scanner library not loaded. Please check your connection.', '⚠️');
    return;
  }

  html5QrCode = new Html5Qrcode('qr-reader');
  html5QrCode.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: { width: 250, height: 250 } },
    (decodedText) => {
      handleQRResult(decodedText);
      stopQRScanner();
    },
    () => { /* ignore errors during scanning */ }
  ).then(() => {
    if (startBtn) startBtn.style.display = 'none';
    if (stopBtn) stopBtn.style.display = 'inline-flex';
    if (overlay) overlay.style.display = 'none';
  }).catch(err => {
    showToast('Camera access denied or unavailable', '⚠️');
    console.error('QR Scanner error:', err);
  });
}

function stopQRScanner() {
  const startBtn = document.getElementById('startScanBtn');
  const stopBtn = document.getElementById('stopScanBtn');
  const overlay = document.getElementById('scannerOverlay');

  if (html5QrCode) {
    html5QrCode.stop().then(() => {
      html5QrCode.clear();
    }).catch(() => {});
  }

  if (startBtn) startBtn.style.display = 'inline-flex';
  if (stopBtn) stopBtn.style.display = 'none';
  if (overlay) overlay.style.display = 'flex';
}

function handleQRResult(data) {
  try {
    const parsed = JSON.parse(data);
    if (parsed.token) {
      showScannedResult(parsed.token, parsed.patient, parsed.dept, parsed.doctor);
    }
  } catch {
    // Try as plain token number
    showScannedResult(data.trim());
  }
}

function showScannedResult(tokenNumber, patient, dept, doctor) {
  const emptyState = document.getElementById('scanEmptyState');
  const successState = document.getElementById('scanSuccess');

  const token = tokenMgr.findToken(tokenNumber);

  if (emptyState) emptyState.style.display = 'none';
  if (successState) successState.style.display = 'block';

  document.getElementById('scanToken').textContent = tokenNumber;
  document.getElementById('scanPatient').textContent = patient || (token ? token.patientName : 'Unknown');
  document.getElementById('scanDept').textContent = dept || (token ? token.department : 'Unknown');
  document.getElementById('scanDoctor').textContent = doctor || (token ? token.doctor : 'Unknown');
  document.getElementById('scanStatus').textContent = token ? token.status : 'Not found';

  currentScannedToken = tokenNumber;
  playChime('success');

  const confirmBtn = document.getElementById('confirmCheckinBtn');
  if (confirmBtn) {
    if (token && token.status === 'waiting') {
      confirmBtn.style.display = 'block';
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = '✓ Confirm Check-In';
    } else if (token && token.status !== 'waiting') {
      confirmBtn.style.display = 'block';
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = token.status === 'checked-in' ? '✓ Already Checked In' : `Status: ${token.status}`;
    } else {
      confirmBtn.style.display = 'none';
    }
  }
}

function confirmCheckIn() {
  if (!currentScannedToken) return;
  const result = tokenMgr.checkInToken(currentScannedToken);
  if (result) {
    showToast(`${result.patientName} checked in as ${result.tokenNumber}`, '✅');
    showLiveAlert(`${result.patientName} has checked in — Token ${result.tokenNumber}`, 'success');
    const btn = document.getElementById('confirmCheckinBtn');
    if (btn) {
      btn.innerHTML = '✅ Checked In!';
      btn.disabled = true;
      btn.classList.add('checked');
    }
    document.getElementById('scanStatus').textContent = 'checked-in';
    renderRecentCheckins();
  } else {
    showToast('Check-in failed — token may already be checked in', '⚠️');
  }
}

function manualCheckIn() {
  const input = document.getElementById('manualTokenInput');
  if (!input) return;
  const tokenNumber = input.value.trim().toUpperCase();
  if (!tokenNumber) {
    showToast('Please enter a token number', '⚠️');
    return;
  }
  showScannedResult(tokenNumber);
  input.value = '';
}

// ---- Render Recent Check-ins (Scanner Page) ----
function renderRecentCheckins() {
  const list = document.getElementById('recentCheckins');
  if (!list) return;
  const checkins = tokenMgr.getRecentCheckins();
  if (checkins.length === 0) {
    list.innerHTML = '<li class="no-recent">No check-ins yet today</li>';
    return;
  }
  list.innerHTML = checkins.map(c => `
    <li class="recent-item">
      <span class="ri-token">${c.tokenNumber}</span>
      <span class="ri-name">${c.patientName}</span>
      <span class="ri-time">${c.time}</span>
    </li>
  `).join('');
}

// ---- Token Queue Display Page ----
function initTokenQueuePage() {
  const page = document.querySelector('.token-queue-page');
  if (!page) return;

  // Clock
  function updateClock() {
    const clock = document.getElementById('tqClock');
    if (clock) {
      clock.textContent = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
  }
  updateClock();
  setInterval(updateClock, 1000);

  // Render queue
  function renderQueueDisplay() {
    const serving = tokenMgr.getCurrentServing();
    const nowToken = document.getElementById('nowServingToken');
    const nowPatient = document.getElementById('nowServingPatient');
    const nowDept = document.getElementById('nowServingDept');

    if (serving) {
      if (nowToken) nowToken.textContent = serving.tokenNumber;
      if (nowPatient) nowPatient.textContent = serving.patientName;
      if (nowDept) nowDept.textContent = `${serving.department} • ${serving.doctor}`;
    } else {
      if (nowToken) nowToken.textContent = '---';
      if (nowPatient) nowPatient.textContent = 'Waiting for patients...';
      if (nowDept) nowDept.textContent = '';
    }

    // Upcoming list
    const queueList = document.getElementById('tqQueueList');
    const waiting = tokenMgr.getWaitingQueue();
    if (queueList) {
      if (waiting.length === 0) {
        queueList.innerHTML = '<div class="tq-empty-state">No patients in queue</div>';
      } else {
        queueList.innerHTML = waiting.slice(0, 6).map((t, i) => `
          <div class="tq-queue-item animate-in" style="animation-delay: ${i * 0.1}s">
            <div class="tq-qi-num">${t.tokenNumber}</div>
            <div class="tq-qi-info">
              <div class="tq-qi-name">${t.patientName}</div>
              <div class="tq-qi-dept">${t.department}</div>
            </div>
            <span class="status-badge ${t.status}">${t.status === 'checked-in' ? 'Checked In' : 'Waiting'}</span>
            <div class="tq-qi-wait">~${(i + 1) * 8} min</div>
          </div>
        `).join('');
      }
    }

    // Stats
    const totalEl = document.getElementById('tqTotalWaiting');
    const avgEl = document.getElementById('tqAvgWait');
    const servedEl = document.getElementById('tqServedToday');
    if (totalEl) totalEl.textContent = waiting.length;
    if (avgEl) avgEl.textContent = `${Math.max(waiting.length * 4, 0)} min`;
    if (servedEl) servedEl.textContent = tokenMgr.getServedToday();
  }

  renderQueueDisplay();
  // Auto-refresh every 2 seconds
  setInterval(renderQueueDisplay, 2000);
}

// ---- Live Polling for Token Updates ----
let lastQueueState = null;

function pollTokenUpdates() {
  const queueStr = localStorage.getItem('mednexus_token_queue');
  if (queueStr !== lastQueueState) {
    lastQueueState = queueStr;

    // Check if my token status changed
    const myToken = tokenMgr.getMyToken();
    if (myToken) {
      const updated = tokenMgr.findToken(myToken.tokenNumber);
      if (updated && updated.status !== myToken.status) {
        tokenMgr.saveMyToken(updated);
        if (updated.status === 'serving') {
          showLiveAlert(`🎉 It's your turn! Token ${updated.tokenNumber} is now being served!`, 'urgent');
        } else if (updated.status === 'checked-in') {
          showLiveAlert(`Token ${updated.tokenNumber} checked in successfully`, 'success');
        }
        renderMyToken();
      }

      // Position alert
      if (updated && updated.status === 'waiting') {
        const pos = tokenMgr.getPositionOf(updated.tokenNumber);
        if (pos === 2) {
          showLiveAlert(`Almost your turn! You are next in line — Token ${updated.tokenNumber}`, 'alert');
        }
      }
    }

    // Re-render queue displays
    renderDashQueue();
  }
}

// ---- Seed Demo Data ----
function seedDemoTokens() {
  const queue = tokenMgr.getQueue();
  if (queue.length > 0) return; // Don't seed if data exists

  const demoTokens = [
    { tokenNumber: 'MN-001', patientName: 'Alice Johnson', department: 'Cardiology', doctor: 'Dr. Sarah Wilson', status: 'serving', createdAt: new Date().toISOString(), checkedInAt: new Date().toISOString() },
    { tokenNumber: 'MN-002', patientName: 'Bob Smith', department: 'Orthopedics', doctor: 'Dr. James Brown', status: 'checked-in', createdAt: new Date().toISOString(), checkedInAt: new Date().toISOString() },
    { tokenNumber: 'MN-003', patientName: 'Carol Davis', department: 'Dermatology', doctor: 'Dr. Raj Patel', status: 'waiting', createdAt: new Date().toISOString(), checkedInAt: null },
    { tokenNumber: 'MN-004', patientName: 'David Lee', department: 'Neurology', doctor: 'Dr. Emily Chen', status: 'waiting', createdAt: new Date().toISOString(), checkedInAt: null },
    { tokenNumber: 'MN-005', patientName: 'Eva Martinez', department: 'General Medicine', doctor: 'Dr. Lisa Park', status: 'waiting', createdAt: new Date().toISOString(), checkedInAt: null }
  ];
  tokenMgr.saveQueue(demoTokens);
  localStorage.setItem(tokenMgr.SERVED_KEY, '7');
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
  new ParticleField('particles-canvas');
  initNavbar();
  initLoginForm();
  initDashboard();

  // Token system
  seedDemoTokens();
  initTokenQueuePage();
  renderRecentCheckins();
  requestNotificationPermission();

  // Start live polling (every 2 seconds)
  setInterval(pollTokenUpdates, 2000);
});

