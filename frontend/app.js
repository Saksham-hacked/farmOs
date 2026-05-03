/* ═══════════════════════════════════════
   FarmEnergyOS — app.js
═══════════════════════════════════════ */

const API = 'http://127.0.0.1:5000';

let sensorData = {};
let sliderTimer = null;

// ── Pump definitions ──────────────────────────────────
const PUMPS = [
  { key: 'pumpA', name: 'Pump A', zone: 'Wheat Zone'    },
  { key: 'pumpB', name: 'Pump B', zone: 'Potato Zone'   },
  { key: 'pumpC', name: 'Pump C', zone: 'Cotton Zone'   },
  { key: 'pumpD', name: 'Pump D', zone: 'Sugarcane Zone'},
];

// ══════════════════════════════════════
// SENSOR DATA
// ══════════════════════════════════════
async function fetchSensorData() {
  try {
    const res  = await fetch(`${API}/api/sensor-data`);
    const data = await res.json();
    sensorData = data;
    updateStatsUI(data);
    updatePumpUI(data.pump_status);
    updateXfmrBarFromSensor(data.transformer_load);
  } catch (err) {
    console.warn('Sensor fetch error:', err);
  }
}

function updateStatsUI(d) {
  setVal('val-voltage',  d.grid_voltage.toFixed(1));
  setVal('val-pumps',    d.active_pumps);
  setVal('val-moisture', d.soil_moisture.toFixed(1));
  setVal('val-temp',     d.temperature.toFixed(1));
  setVal('val-load',     d.transformer_load.toFixed(1));
  setVal('val-cost',     Math.round(d.cost_saved));

  // Badges
  setBadge('badge-voltage',  d.grid_voltage,
    { green: [220,240], amber: [240,243], red: [243,999] });
  setBadge('badge-pumps', d.active_pumps,
    { green: [0,2], amber: [2,3], red: [3,9] });
  setBadge('badge-moisture', d.soil_moisture,
    { red: [0,35], amber: [35,50], green: [50,100] });
  setBadge('badge-temp', d.temperature,
    { green: [0,35], amber: [35,39], red: [39,99] });
  setBadge('badge-load', d.transformer_load,
    { green: [0,70], amber: [70,85], red: [85,101] });

  // badge-cost always green
  const bc = document.getElementById('badge-cost');
  bc.textContent = '₹ Saving';
  bc.className = 'stat-badge badge-green';
}

function setVal(id, v) {
  const el = document.getElementById(id);
  if (el) el.textContent = v;
}

function setBadge(id, value, ranges) {
  const el = document.getElementById(id);
  if (!el) return;
  const labels = { green: '● Normal', amber: '▲ Warning', red: '✕ Alert' };
  const cls    = { green: 'badge-green', amber: 'badge-amber', red: 'badge-red' };

  let picked = 'green';
  for (const [color, [lo, hi]] of Object.entries(ranges)) {
    if (value >= lo && value < hi) { picked = color; break; }
  }
  el.textContent = labels[picked];
  el.className   = `stat-badge ${cls[picked]}`;
}

// ══════════════════════════════════════
// PUMP UI
// ══════════════════════════════════════
function buildPumpGrid() {
  const grid = document.getElementById('pump-grid');
  grid.innerHTML = PUMPS.map(p => `
    <div class="pump-card" id="pc-${p.key}">
      <div class="pump-header">
        <div>
          <div class="pump-name">${p.name}</div>
          <div class="pump-zone">${p.zone}</div>
        </div>
        <div class="pump-status-badge status-standby" id="ps-${p.key}">Standby</div>
      </div>
      <div class="pump-bar-wrap">
        <div class="pump-bar" id="pb-${p.key}" style="width:0%;background:var(--txt3)"></div>
      </div>
      <div class="pump-load-text" id="pl-${p.key}">0%</div>
    </div>
  `).join('');
}

function updatePumpUI(pumpStatus) {
  if (!pumpStatus) return;
  for (const p of PUMPS) {
    const ps = pumpStatus[p.key];
    if (!ps) continue;

    const card = document.getElementById(`pc-${p.key}`);
    const badge = document.getElementById(`ps-${p.key}`);
    const bar   = document.getElementById(`pb-${p.key}`);
    const lbl   = document.getElementById(`pl-${p.key}`);

    card.className = 'pump-card ' + (
      ps.running ? 'running' :
      ps.delayed_minutes > 0 ? 'delayed' : ''
    );

    if (ps.running) {
      badge.textContent = 'Running';
      badge.className   = 'pump-status-badge status-running';
    } else if (ps.delayed_minutes > 0) {
      badge.textContent = `Delayed ${ps.delayed_minutes}m`;
      badge.className   = 'pump-status-badge status-delayed';
    } else {
      badge.textContent = 'Standby';
      badge.className   = 'pump-status-badge status-standby';
    }

    const load = ps.load_percent || 0;
    bar.style.width = `${load}%`;
    bar.style.background = load > 85 ? 'var(--danger)' :
                           load > 65 ? 'var(--warn)' : 'var(--accent)';
    lbl.textContent = `${load}%`;
  }
}

// ══════════════════════════════════════
// TRANSFORMER BAR
// ══════════════════════════════════════
function updateXfmrBarFromSensor(pct) {
  const slider = document.getElementById('xfmr-slider');
  // Only update bar if slider hasn't been recently moved
  updateXfmrBar(pct);
  slider.value = Math.round(pct);
  document.getElementById('slider-val').textContent = `${Math.round(pct)}%`;
}

function updateXfmrBar(pct) {
  const fill  = document.getElementById('xfmr-bar');
  const label = document.getElementById('xfmr-pct');
  fill.style.width = `${pct}%`;
  fill.style.background = pct > 85 ? 'var(--danger)' :
                          pct > 70 ? 'var(--warn)'   : 'var(--accent)';
  label.textContent = `${Math.round(pct)}%`;
}

async function updateTransformerLoad(value) {
  const pct = parseInt(value);
  updateXfmrBar(pct);
  document.getElementById('slider-val').textContent = `${pct}%`;

  const box = document.getElementById('ai-decision');
  box.className = 'ai-decision-box';
  box.textContent = '⏳ AI is analyzing transformer load…';

  try {
    const res  = await fetch(`${API}/api/transformer-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ load_percent: pct })
    });
    const data = await res.json();

    if (data.error) {
      box.textContent = `⚠️ ${data.error}`;
      box.className = 'ai-decision-box has-content danger';
      return;
    }

    const actionEmoji = data.action === 'safe' ? '✅' :
                        data.action === 'delayed' ? '⏱' : '🚫';
    const pumpsText = data.affected_pumps && data.affected_pumps.length
      ? ` (${data.affected_pumps.join(', ')})` : '';

    box.textContent = `${actionEmoji} ${data.message}${pumpsText}`;
    box.className = 'ai-decision-box has-content ' +
      (data.action === 'safe' ? '' : data.action === 'delayed' ? 'warning' : 'danger');

  } catch (err) {
    box.textContent = `⚠️ Could not reach AI. Is the backend running?`;
    box.className = 'ai-decision-box has-content danger';
  }
}

// Debounced slider
document.addEventListener('DOMContentLoaded', () => {
  const slider = document.getElementById('xfmr-slider');
  slider.addEventListener('input', (e) => {
    updateXfmrBar(e.target.value);
    document.getElementById('slider-val').textContent = `${e.target.value}%`;
    clearTimeout(sliderTimer);
    sliderTimer = setTimeout(() => updateTransformerLoad(e.target.value), 600);
  });
});

// ══════════════════════════════════════
// CHAT
// ══════════════════════════════════════
function appendMessage(role, text) {
  const container = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = `msg ${role}`;

  const now = new Date();
  const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  div.innerHTML = `
    <div class="msg-bubble">${escapeHtml(text)}</div>
    <div class="msg-time">${time}</div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return div;
}

function appendTyping() {
  const container = document.getElementById('chat-messages');
  const wrap = document.createElement('div');
  wrap.className = 'msg ai';
  wrap.id = 'typing-wrap';
  wrap.innerHTML = `<div class="typing-indicator">
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
  </div>`;
  container.appendChild(wrap);
  container.scrollTop = container.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typing-wrap');
  if (el) el.remove();
}

async function sendChat() {
  const input = document.getElementById('chat-input');
  const btn   = document.getElementById('send-btn');
  const message = input.value.trim();
  if (!message) return;

  input.value = '';
  input.disabled = true;
  btn.disabled = true;

  appendMessage('user', message);
  appendTyping();

  try {
    const res  = await fetch(`${API}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, sensor_data: sensorData })
    });
    const data = await res.json();
    removeTyping();
    appendMessage('ai', data.reply || '⚠️ No reply received.');
  } catch (err) {
    removeTyping();
    appendMessage('ai', '⚠️ Could not reach AI. Please make sure the backend is running on port 5000.');
  }

  input.disabled = false;
  btn.disabled   = false;
  input.focus();
}

function quickFill(text) {
  const input = document.getElementById('chat-input');
  input.value = text;
  input.focus();
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n/g, '<br>');
}

// ══════════════════════════════════════
// SCHEDULE
// ══════════════════════════════════════
async function generateSchedule() {
  const btn  = document.getElementById('gen-btn');
  const icon = document.getElementById('gen-icon');
  btn.disabled = true;
  icon.innerHTML = '<span class="spinner">⟳</span>';

  try {
    const res  = await fetch(`${API}/api/generate-schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sensor_data: sensorData })
    });
    const data = await res.json();

    if (data.error) {
      alert(`Schedule error: ${data.error}`);
      return;
    }

    renderSchedule(data);
  } catch (err) {
    alert('Could not generate schedule. Is the backend running?');
  } finally {
    btn.disabled = false;
    icon.textContent = '🌱';
  }
}

const PEAK_HOURS = new Set([6,7,8,9,18,19,20,21]);

function renderSchedule(schedule) {
  const wrap  = document.getElementById('schedule-wrap');
  const grid  = document.getElementById('schedule-grid');
  const hours = document.getElementById('schedule-hours');

  grid.innerHTML  = '';
  hours.innerHTML = '';
  wrap.style.display = 'block';

  const colors = {
    0: '#1e2d3d',
    1: 'rgba(0,229,160,0.25)',
    2: 'rgba(245,166,35,0.45)',
    3: 'rgba(245,166,35,0.7)',
    4: 'rgba(255,71,87,0.65)',
  };

  for (let i = 0; i < 24; i++) {
    const item   = schedule[i] || {};
    const pumps  = ['pump_a','pump_b','pump_c','pump_d'].filter(k => item[k]);
    const count  = pumps.length;
    const isPeak = PEAK_HOURS.has(i);

    const cell = document.createElement('div');
    cell.className = 'sched-cell' + (isPeak ? ' peak' : '');
    cell.style.background = colors[count] || colors[0];
    if (isPeak) cell.style.borderColor = 'rgba(255,71,87,0.4)';

    // Tooltip handlers
    cell.addEventListener('mousemove', (e) => {
      const tip = document.getElementById('tooltip');
      const names = pumps.map(k => k.replace('pump_','Pump ').toUpperCase());
      document.getElementById('tip-hour').textContent   = `Hour ${i}:00${isPeak ? ' ⚡ PEAK TARIFF' : ''}`;
      document.getElementById('tip-pumps').textContent  = names.length ? `Active: ${names.join(', ')}` : 'No pumps running';
      document.getElementById('tip-reason').textContent = item.reason || '';
      tip.style.left    = `${e.clientX + 12}px`;
      tip.style.top     = `${e.clientY + 12}px`;
      tip.classList.add('visible');
    });

    cell.addEventListener('mouseleave', () => {
      document.getElementById('tooltip').classList.remove('visible');
    });

    grid.appendChild(cell);

    // Hour label
    const lbl = document.createElement('div');
    lbl.className   = 'hour-label';
    lbl.textContent = String(i).padStart(2,'0');
    hours.appendChild(lbl);
  }

  // Scroll into view
  wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ══════════════════════════════════════
// INIT
// ══════════════════════════════════════
function init() {
  buildPumpGrid();

  // Welcome message
  appendMessage('ai',
    'Hello! I am your FarmEnergyOS AI assistant. I can help you with irrigation timing, pump scheduling, and energy cost optimization. What would you like to know?'
  );

  // Initial fetch + polling
  fetchSensorData();
  setInterval(fetchSensorData, 5000);
}

document.addEventListener('DOMContentLoaded', init);
