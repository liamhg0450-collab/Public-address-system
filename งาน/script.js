const SUPABASE_URL = "https://nekmfoggnyjiazzhbwlp.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5la21mb2dnbnlqaWF6emhid2xwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NDEzNjcsImV4cCI6MjExNDAxNzM2N30.nPgIINhnrMBsiNCjmTinKaQT01TbUsNICceskvyvC_0";
const db = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

// ===== ข้อมูลเริ่มต้น (Default Data) =====
const defaultSchedules = [
  { id: 1, time: '08:00', title: 'เพลงชาติไทยและกิจกรรมหน้าเสาธง', type: 'เพลงตามสาย', days: 'จ-ศ', active: true },
  { id: 2, time: '08:30', title: 'กริ่งเข้าเรียนคาบที่ 1', type: 'เสียงกริ่ง', days: 'จ-ศ', active: true },
  { id: 3, time: '12:00', title: 'เสียงกริ่งพักเที่ยงและเปิดเพลงบรรเลง', type: 'เพลงตามสาย', days: 'จ-ศ', active: true },
  { id: 4, time: '13:00', title: 'กริ่งเข้าเรียนภาคบ่าย', type: 'เสียงกริ่ง', days: 'จ-ศ', active: true },
  { id: 5, time: '16:00', title: 'กริ่งเลิกเรียนและเพลงมาร์ชโรงเรียน', type: 'เพลงตามสาย', days: 'จ-ศ', active: true }
];

const defaultTracks = [
  { id: 1, icon: '🚩', title: 'เพลงชาติไทย (Instrumental & Vocal)', category: 'เพลงพิธีการ', duration: '01:30', seconds: 90 },
  { id: 2, icon: '🔔', title: 'เสียงกริ่งโรงเรียน (Classic Chime)', category: 'เสียงกริ่ง', duration: '00:08', seconds: 8 },
  { id: 3, icon: '☕', title: 'เพลงบรรเลงพักเที่ยง (Lo-Fi Relax)', category: 'เพลงผ่อนคลาย', duration: '03:45', seconds: 225 },
  { id: 4, icon: '🥁', title: 'เพลงมาร์ชโรงเรียน (School March)', category: 'เพลงประจำสถาบัน', duration: '02:20', seconds: 140 },
  { id: 5, icon: '⚠', title: 'เสียงประกาศเตือนฉุกเฉิน (Chime)', category: 'เสียงประกาศ', duration: '00:10', seconds: 10 }
];

const defaultLogs = [
  { time: '27/12/2569 16:46:59', level: 'INFO', detail: 'เข้าสู่ระบบสำเร็จโดย admin (ผู้ดูแลระบบ)', source: 'Auth' },
  { time: '27/12/2569 16:26:46', level: 'INFO', detail: 'ออกจากระบบโดย admin', source: 'Auth' },
  { time: '27/12/2026 14:20:05', level: 'INFO', detail: 'ระบบเริ่มต้นทำงานปกติ เชื่อมต่อเครือข่าย LAN สำเร็จ', source: 'System' },
  { time: '27/12/2026 13:00:00', level: 'BELL', detail: 'เล่นเสียงกริ่งเข้าเรียนภาคบ่าย (ความคลาดเคลื่อน +0.08 วินาที)', source: 'Auto Scheduler' },
  { time: '27/12/2026 12:00:00', level: 'INFO', detail: 'เปิดเพลงบรรเลงพักเที่ยงอัตโนมัติ (ความดัง 75%)', source: 'Auto Scheduler' },
  { time: '27/12/2026 10:15:22', level: 'ALERT', detail: 'ตรวจพบเสียงพูดผ่านไมค์ ตัดเสียงเพลงภายใน 0.34 วินาที', source: 'VOX Mic' },
  { time: '27/12/2026 08:00:00', level: 'INFO', detail: 'เปิดเพลงชาติไทยและกิจกรรมหน้าเสาธง', source: 'Auto Scheduler' }
];

let schedules = JSON.parse(localStorage.getItem('pa_schedules')) || defaultSchedules;
let tracks = [...defaultTracks];
let logs = JSON.parse(localStorage.getItem('pa_logs')) || defaultLogs;
let currentUser = JSON.parse(localStorage.getItem('pa_user')) || null;

// เก็บคำสั่งที่ค้างไว้ รอทำหลังล็อกอินสำเร็จ
let pendingAction = null;
let pendingPage = null;

function mapScheduleRow(row) {
  const title = row.audio_title ?? row.title ?? 'ไม่ระบุชื่อรายการ';
  let type = row.type;
  if (!type) {
    if (title.includes('กริ่ง')) type = 'เสียงกริ่ง';
    else if (title.includes('ประกาศ')) type = 'เสียงประกาศ';
    else type = 'เพลงตามสาย';
  }
  return {
    id: row.id,
    time: row.play_time ?? row.time ?? '00:00',
    title,
    type,
    days: row.days ?? 'จ-ศ',
    active: row.is_active ?? row.active ?? true
  };
}

async function fetchSchedulesFromSupabase() {
  if (!db) return;
  const { data, error } = await db
    .from('schedules')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    console.error('โหลด schedules จาก Supabase ไม่สำเร็จ:', error);
    return;
  }

  if (Array.isArray(data) && data.length > 0) {
    schedules = data.map(mapScheduleRow);
    localStorage.setItem('pa_schedules', JSON.stringify(schedules));
    renderSchedules();
  }
}

function requireLogin(action, targetPage = null) {
  if (currentUser) {
    if (typeof action === 'function') action();
    return true;
  }
  pendingAction = typeof action === 'function' ? action : null;
  pendingPage = targetPage;
  alert('กรุณาเข้าสู่ระบบก่อนใช้งานฟีเจอร์หรือหน้านี้');
  showPage('login');
  return false;
}

// ===== นาฬิกาอนาล็อกมุมซ้ายบน =====
function updateClock() {
  const now = new Date();
  const mins = now.getMinutes();
  const hrs = now.getHours() % 12;
  document.getElementById('hourHand').style.transform = `rotate(${(hrs * 30) + (mins * 0.5)}deg)`;
  document.getElementById('minHand').style.transform = `rotate(${mins * 6}deg)`;
}
setInterval(updateClock, 1000);
updateClock();

// ===== การสลับหน้า (Navigation) =====
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const target = document.getElementById(`page-${pageId}`);
  if (target) target.classList.add('active');
  const activeBtn = document.querySelector(`.nav-btn[data-page="${pageId}"]`);
  if (activeBtn) activeBtn.classList.add('active');
}

const protectedPages = ['schedule', 'library', 'info'];

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const page = btn.dataset.page;
    if (page === 'login' && currentUser) {
      if (confirm(`ออกจากระบบ (${currentUser.username}) หรือไม่?`)) {
        addLog('INFO', `ออกจากระบบโดย ${currentUser.username}`, 'Auth');
        currentUser = null;
        localStorage.removeItem('pa_user');
        updateAuthUI();
        showPage('home');
      }
      return;
    }
    if (protectedPages.includes(page) && !currentUser) {
      requireLogin(null, page);
      return;
    }
    showPage(page);
  });
});

document.querySelectorAll('[data-goto]').forEach(btn => {
  btn.addEventListener('click', () => {
    const page = btn.dataset.goto;
    if (protectedPages.includes(page) && !currentUser) {
      requireLogin(null, page);
      return;
    }
    showPage(page);
  });
});

// ===== Web Audio API (สร้างเสียงกริ่งโรงเรียนจริง) =====
function playBellSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  const volume = document.getElementById('volumeSlider').value / 100;
  const notes = [659.25, 523.25, 587.33, 392.00];

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.45);
    gain.gain.setValueAtTime(volume * 0.4, ctx.currentTime + i * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.45 + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + i * 0.45);
    osc.stop(ctx.currentTime + i * 0.45 + 0.85);
  });
}

// ===== ระบบเครื่องเล่นเพลง (Player) =====
let currentTrackIndex = 0;
let isPlaying = false;
let elapsed = 0;
let playerTimer = null;

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${m}:${s}`;
}

function updatePlayerUI() {
  const track = tracks[currentTrackIndex];
  document.getElementById('currentTrackTitle').textContent = track.title;
  document.getElementById('durationText').textContent = track.duration;
  document.getElementById('currentTimeText').textContent = formatTime(elapsed);
  document.getElementById('progressFill').style.width = `${(elapsed / track.seconds) * 100}%`;
  document.getElementById('playPauseBtn').textContent = isPlaying ? '⏸' : '▶';
  document.getElementById('playerStatus').textContent = isPlaying ? 'กำลังเล่น' : 'หยุดชั่วคราว';
}

function togglePlay() {
  isPlaying = !isPlaying;
  if (isPlaying) {
    playerTimer = setInterval(() => {
      elapsed++;
      if (elapsed >= tracks[currentTrackIndex].seconds) {
        elapsed = 0;
        isPlaying = false;
        clearInterval(playerTimer);
      }
      updatePlayerUI();
    }, 1000);
  } else {
    clearInterval(playerTimer);
  }
  updatePlayerUI();
}

function stopPlayer() {
  isPlaying = false;
  elapsed = 0;
  clearInterval(playerTimer);
  updatePlayerUI();
}

document.getElementById('playPauseBtn').addEventListener('click', () => {
  requireLogin(() => togglePlay());
});
document.getElementById('stopBtn').addEventListener('click', () => {
  requireLogin(() => stopPlayer());
});
document.getElementById('prevBtn').addEventListener('click', () => {
  requireLogin(() => {
    currentTrackIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    stopPlayer();
  });
});
document.getElementById('nextBtn').addEventListener('click', () => {
  requireLogin(() => {
    currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
    stopPlayer();
  });
});

document.getElementById('volumeSlider').addEventListener('input', (e) => {
  document.getElementById('volumeText').textContent = `${e.target.value}%`;
});

document.getElementById('testBellBtn').addEventListener('click', () => {
  requireLogin(() => {
    playBellSound();
    addLog('BELL', 'ทดสอบเสียงกริ่งโรงเรียนผ่าน Web Audio API', 'Manual Control');
  });
});

document.getElementById('emergencyMuteBtn').addEventListener('click', () => {
  requireLogin(() => {
    stopPlayer();
    addLog('ALERT', 'ตัดเสียงฉุกเฉินเพื่อพูดผ่านไมโครโฟน', 'VOX Mic');
    alert('ตัดเสียงเพลงฉุกเฉินเรียบร้อยแล้ว (พร้อมพูดผ่านไมโครโฟน)');
  });
});

// ===== ระบบตั้งเวลาเปิด-ปิด (Scheduler) =====
function saveSchedules() {
  localStorage.setItem('pa_schedules', JSON.stringify(schedules));
}

function renderSchedules() {
  const tbody = document.getElementById('scheduleTableBody');
  const upcoming = document.getElementById('upcomingList');
  tbody.innerHTML = '';
  upcoming.innerHTML = '';

  const sorted = [...schedules].sort((a, b) => a.time.localeCompare(b.time));

  sorted.forEach(item => {
    const badgeClass = item.type === 'เสียงกริ่ง' ? 'badge-bell' : item.type === 'เสียงประกาศ' ? 'badge-alert' : 'badge-music';
    tbody.innerHTML += `
      <tr>
        <td class="gold-text"><strong>${item.time}</strong></td>
        <td>${item.title}</td>
        <td><span class="badge-type ${badgeClass}">${item.type}</span></td>
        <td><button class="toggle-btn ${item.active ? '' : 'off'}" onclick="toggleSchedule(${item.id})">${item.active ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}</button></td>
        <td><button class="del-btn" onclick="deleteSchedule(${item.id})">🗑</button></td>
      </tr>
    `;

    if (item.active) {
      upcoming.innerHTML += `
        <div class="upcoming-item">
          <span class="time-pill">${item.time}</span>
          <div class="upcoming-info">
            <h4>${item.title}</h4>
            <small>${item.type}</small>
          </div>
          <span class="gold-text">✔</span>
        </div>
      `;
    }
  });
}

window.toggleSchedule = (id) => {
  requireLogin(async () => {
    const target = schedules.find(s => s.id === id);
    if (!target) return;
    const nextActive = !target.active;

    target.active = nextActive;
    saveSchedules();
    renderSchedules();

    if (db) {
      const { error } = await db
        .from('schedules')
        .update({ is_active: nextActive })
        .eq('id', id);
      if (error) console.error('อัปเดตสถานะใน Supabase ไม่สำเร็จ:', error);
    }
  });
};

window.deleteSchedule = (id) => {
  requireLogin(async () => {
    schedules = schedules.filter(s => s.id !== id);
    saveSchedules();
    renderSchedules();

    if (db) {
      const { error } = await db.from('schedules').delete().eq('id', id);
      if (error) console.error('ลบ schedules ใน Supabase ไม่สำเร็จ:', error);
    }
    addLog('INFO', 'ลบรายการตารางเวลาออกจากระบบ', 'Scheduler');
  });
};

document.getElementById('scheduleForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!requireLogin()) return;
  const time = document.getElementById('schedTime').value;
  const title = document.getElementById('schedTitle').value.trim();
  const type = document.getElementById('schedType').value;

  if (db) {
    const { data, error } = await db
      .from('schedules')
      .insert([{
        audio_title: title,
        play_time: time,
        days: 'จ-ศ',
        is_active: true
      }])
      .select();

    if (error) {
      console.error('เพิ่ม schedules ลง Supabase ไม่สำเร็จ:', error);
      alert('บันทึกฐานข้อมูลไม่สำเร็จ ดูรายละเอียดใน Console');
      return;
    }

    if (Array.isArray(data) && data[0]) {
      schedules.push(mapScheduleRow(data[0]));
    } else {
      await fetchSchedulesFromSupabase();
    }
  } else {
    schedules.push({ id: Date.now(), time, title, type, days: 'จ-ศ', active: true });
  }

  saveSchedules();
  renderSchedules();
  addLog('INFO', `เพิ่มรายการตั้งเวลาใหม่: ${time} ${title}`, 'Scheduler');
  e.target.reset();
});

// ===== คลังเพลงและเสียง (Library) =====
function renderLibrary() {
  const grid = document.getElementById('libraryGrid');
  grid.innerHTML = '';
  tracks.forEach((t, idx) => {
    grid.innerHTML += `
      <div class="track-card">
        <div class="track-icon">${t.icon}</div>
        <div class="track-meta">
          <h4>${t.title}</h4>
          <small>${t.category} • ${t.duration}</small>
        </div>
        <button class="play-mini" onclick="selectTrack(${idx})">▶</button>
      </div>
    `;
  });
}

window.selectTrack = (idx) => {
  requireLogin(() => {
    currentTrackIndex = idx;
    stopPlayer();
    showPage('home');
    if (tracks[idx].category === 'เสียงกริ่ง') {
      playBellSound();
    } else {
      togglePlay();
    }
  });
};

document.getElementById('audioUpload').addEventListener('change', (e) => {
  if (!requireLogin()) return;
  const file = e.target.files[0];
  if (!file) return;
  tracks.push({
    id: Date.now(),
    icon: '🎧',
    title: file.name,
    category: 'ไฟล์อัปโหลด',
    duration: '01:00',
    seconds: 60
  });
  renderLibrary();
  addLog('INFO', `อัปโหลดไฟล์เสียงใหม่: ${file.name}`, 'Library');
});

// ===== ระบบบันทึกประวัติ (Logs) =====
function addLog(level, detail, source) {
  const now = new Date();
  const timeStr = now.toLocaleString('th-TH');
  logs.unshift({ time: timeStr, level, detail, source });
  localStorage.setItem('pa_logs', JSON.stringify(logs));
  renderLogs();

  if (db) {
    db.from('play_logs')
      .insert([{ audio_title: detail, level, source }])
      .then(({ error }) => {
        if (error) {
          console.warn('บันทึก play_logs ข้ามไป:', error.message);
        } else if (typeof fetchLogsFromSupabase === 'function') {
          fetchLogsFromSupabase().then((rows) => {
            if (rows.length) {
              logs = rows.map((r) => ({
                time: r.created_at ? new Date(r.created_at).toLocaleString('th-TH') : timeStr,
                level: r.level || level,
                detail: r.audio_title || r.detail || detail,
                source: r.source || source
              }));
              renderLogs();
            }
          });
        }
      });
  }
}

function renderLogs() {
  const tbody = document.getElementById('logsTableBody');
  const query = document.getElementById('logSearch').value.toLowerCase();
  const levelFilter = document.getElementById('logLevelFilter').value;

  const filtered = logs.filter(l => {
    const matchText = l.detail.toLowerCase().includes(query) || l.source.toLowerCase().includes(query);
    const matchLevel = levelFilter === 'ALL' || l.level === levelFilter;
    return matchText && matchLevel;
  });

  tbody.innerHTML = filtered.map(l => {
    const cls = l.level === 'BELL' ? 'badge-bell' : l.level === 'ALERT' ? 'badge-alert' : 'badge-music';
    return `
      <tr>
        <td class="muted-text">${l.time}</td>
        <td><span class="badge-type ${cls}">${l.level}</span></td>
        <td>${l.detail}</td>
        <td class="gold-text">${l.source}</td>
      </tr>
    `;
  }).join('');
}

document.getElementById('logSearch').addEventListener('input', renderLogs);
document.getElementById('logLevelFilter').addEventListener('change', renderLogs);

// ===== ระบบเข้าสู่ระบบ (Login) =====
function updateAuthUI() {
  document.getElementById('authNavBtn').textContent = currentUser ? `ออกจากระบบ (${currentUser.username})` : 'เข้าสู่ระบบ';
}

document.querySelectorAll('.demo-card').forEach(card => {
  card.addEventListener('click', () => {
    document.getElementById('loginUser').value = card.dataset.user;
    document.getElementById('loginPass').value = card.dataset.pass;
  });
});

document.getElementById('togglePassBtn').addEventListener('click', () => {
  const passInput = document.getElementById('loginPass');
  passInput.type = passInput.type === 'password' ? 'text' : 'password';
});

document.getElementById('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const u = document.getElementById('loginUser').value.trim();
  const p = document.getElementById('loginPass').value;

  if ((u === 'admin' && p === '1234') || (u === 'staff' && p === 'pa2026')) {
    currentUser = { username: u, role: u === 'admin' ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่' };
    if (document.getElementById('rememberMe').checked) {
      localStorage.setItem('pa_user', JSON.stringify(currentUser));
    }
    addLog('INFO', `เข้าสู่ระบบสำเร็จโดย ${u} (${currentUser.role})`, 'Auth');
    updateAuthUI();

    const nextPage = pendingPage || 'home';
    const nextAction = pendingAction;
    pendingPage = null;
    pendingAction = null;

    showPage(nextPage);
    if (typeof nextAction === 'function') nextAction();
  } else {
    alert('ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง');
  }
});
async function addLogToSupabase({ level = 'INFO', detail = '', source = 'System' }) {
  if (!db) {
    console.warn('Supabase not connected (skip insert)');
    return;
  }
  const { error } = await db
    .from('play_logs')
    .insert([{ level, detail, source }]);
  if (error) {
    console.error('addLogToSupabase error:', error);
  } else {
    console.log('Supabase log saved:', { level, detail, source });
  }
}

async function fetchLogsFromSupabase(limit = 50) {
  if (!db) return [];
  const { data, error } = await db
    .from('play_logs')
    .select('*')
    .order('played_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('fetchLogsFromSupabase error:', error);
    return [];
  }
  return data || [];
}
function formatThaiTime(isoString) {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleString('th-TH', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}
// ===== เริ่มต้นทำงาน =====
updatePlayerUI();
renderSchedules();
renderLibrary();
renderLogs();
updateAuthUI();
fetchSchedulesFromSupabase();

console.log('[PA] DB ready:', Boolean(db), '| logs:', typeof fetchLogsFromSupabase);