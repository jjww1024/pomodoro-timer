const CIRCUMFERENCE = 2 * Math.PI * 116;

const state = {
  mode: 'focus',
  running: false,
  remaining: 25 * 60,
  total: 25 * 60,
  completedSessions: 0,
  intervalId: null,
  settings: { focus: 25, break: 5, longBreak: 15 },
};

const modeConfig = {
  focus:        { label: '집중 시간',  bodyClass: '',                getTotal: () => state.settings.focus * 60 },
  'break':      { label: '짧은 휴식',  bodyClass: 'break-mode',      getTotal: () => state.settings.break * 60 },
  'long-break': { label: '긴 휴식',    bodyClass: 'long-break-mode', getTotal: () => state.settings.longBreak * 60 },
};

// DOM refs
const display       = document.getElementById('display');
const modeLabel     = document.getElementById('mode-label');
const ring          = document.getElementById('ring');
const startBtn      = document.getElementById('start-btn');
const resetBtn      = document.getElementById('reset-btn');
const settingsBtn   = document.getElementById('settings-btn');
const settingsPanel = document.getElementById('settings-panel');
const dotsEl        = document.getElementById('dots');
const sessionCount  = document.getElementById('session-count');
const toast         = document.getElementById('toast');
const modeBtns      = document.querySelectorAll('.mode-btn');

ring.style.strokeDasharray = CIRCUMFERENCE;

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateRing() {
  const frac = state.remaining / state.total;
  ring.style.strokeDashoffset = CIRCUMFERENCE * (1 - frac);
}

function render() {
  display.textContent = formatTime(state.remaining);
  document.title = `${formatTime(state.remaining)} — Pomodoro`;
  updateRing();
  startBtn.innerHTML = state.running ? '&#9646;&#9646;' : '&#9654;';
  startBtn.classList.toggle('running', state.running);
  modeLabel.textContent = modeConfig[state.mode].label;

  // dots: 4 pomodoros per cycle
  dotsEl.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const d = document.createElement('div');
    d.className = 'dot' + (i < state.completedSessions % 4 ? ' filled' : '');
    dotsEl.appendChild(d);
  }
  sessionCount.textContent = `완료한 세션: ${state.completedSessions}`;
}

function switchMode(mode) {
  stop();
  state.mode = mode;
  const cfg = modeConfig[mode];
  state.total = cfg.getTotal();
  state.remaining = state.total;

  document.body.className = cfg.bodyClass;
  modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  render();
}

function tick() {
  if (state.remaining <= 0) {
    complete();
    return;
  }
  state.remaining--;
  render();
}

function start() {
  if (state.running) return;
  state.running = true;
  state.intervalId = setInterval(tick, 1000);
  render();
  requestNotificationPermission();
}

function pause() {
  if (!state.running) return;
  state.running = false;
  clearInterval(state.intervalId);
  render();
}

function stop() {
  state.running = false;
  clearInterval(state.intervalId);
}

function reset() {
  stop();
  state.total = modeConfig[state.mode].getTotal();
  state.remaining = state.total;
  render();
}

function complete() {
  stop();
  state.remaining = 0;
  render();

  if (state.mode === 'focus') {
    state.completedSessions++;
    const isLong = state.completedSessions % 4 === 0;
    showToast(isLong ? '🎉 4세션 완료! 긴 휴식을 취하세요.' : '✅ 집중 완료! 짧은 휴식 시간.');
    notify(isLong ? '긴 휴식 시간!' : '짧은 휴식 시간!');
    setTimeout(() => switchMode(isLong ? 'long-break' : 'break'), 1200);
  } else {
    showToast('💪 휴식 완료! 다시 집중해봐요.');
    notify('집중 시간 시작!');
    setTimeout(() => switchMode('focus'), 1200);
  }
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

function notify(msg) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Pomodoro', { body: msg });
  }
}

// Event listeners
startBtn.addEventListener('click', () => state.running ? pause() : start());
resetBtn.addEventListener('click', reset);

settingsBtn.addEventListener('click', () => {
  settingsPanel.classList.toggle('open');
});

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

// Settings sliders
document.getElementById('focus-dur').addEventListener('input', function() {
  state.settings.focus = +this.value;
  document.getElementById('focus-val').textContent = this.value + '분';
  if (state.mode === 'focus') { stop(); state.total = state.settings.focus * 60; state.remaining = state.total; render(); }
});

document.getElementById('break-dur').addEventListener('input', function() {
  state.settings.break = +this.value;
  document.getElementById('break-val').textContent = this.value + '분';
  if (state.mode === 'break') { stop(); state.total = state.settings.break * 60; state.remaining = state.total; render(); }
});

document.getElementById('long-break-dur').addEventListener('input', function() {
  state.settings.longBreak = +this.value;
  document.getElementById('long-break-val').textContent = this.value + '분';
  if (state.mode === 'long-break') { stop(); state.total = state.settings.longBreak * 60; state.remaining = state.total; render(); }
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); state.running ? pause() : start(); }
  if (e.code === 'KeyR') reset();
});

// Init
render();
