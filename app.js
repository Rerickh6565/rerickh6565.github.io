/* ============================================================
   자비스 비서실 · app.js
   - 로컬 모드: localStorage
   - 연결 모드: Firebase Realtime Database (REST + 실시간 스트림)
   ============================================================ */
'use strict';

/* ───────── 기본 데이터 ───────── */

/* 가족 비서실이 함께 쓰는 기본 DB — 링크만 열면 자동으로 연결됩니다. */
const DEFAULT_DB_URL = 'https://jarvis-family-office-default-rtdb.asia-southeast1.firebasedatabase.app';

/* DB 안의 비밀 경로 — 이 경로만 규칙이 열려 있고 /office 같은 옛 경로는 막혀 있습니다. */
const DB_ROOT = '/office_fam_7x9k2m4p8q';
const PRESENCE_ROOT = '/presence_fam_7x9k2m4p8q';

const SENDERS = [
  { id: 'yabes',  name: '야베스',    short: '야베스', emoji: '👑', role: '대장님',   human: true,
    avatar: 'assets/yabes-avatar.jpg?v=20261128p' },
  { id: 'mom',    name: '엄마',      short: '엄마',   emoji: '🌷', role: '가족',     human: true },
  { id: 'dad',    name: '아빠',      short: '아빠',   emoji: '🌳', role: '가족',     human: true },
  { id: 'bro',    name: '동생',      short: '동생',   emoji: '🐣', role: '가족',     human: true },
  { id: 'jarvis', name: '자비스',    short: '자비스', emoji: '🤵', role: '메인 비서',
    avatar: 'assets/jarvis-avatar.jpg?v=20261128p' },
  { id: 'moontwo', name: '문투',      short: '문투',   emoji: '🤖', role: '서브 비서 · 보조' },
  { id: 'trial',  name: '체험단비서', short: '체험단', emoji: '🛍️', role: '체험단' },
  { id: 'gift',   name: '경품비서',   short: '경품',   emoji: '🎁', role: '경품' },
  { id: 'cal',    name: '일정비서',   short: '일정',   emoji: '📅', role: '일정' },
  { id: 'review', name: '리뷰비서',   short: '리뷰',   emoji: '⭐', role: '리뷰' }
];

const SENDER_BY_ID = SENDERS.reduce((acc, s) => { acc[s.id] = s; return acc; }, {});

/* 프로필 사진을 쓰는 비서 — 초성·이모지 글자 대신 이 이미지가 원형 칸에 들어갑니다. */
const AVATARS = SENDERS.reduce((acc, s) => { if (s.avatar) acc[s.id] = s.avatar; return acc; }, {});

/* 작은 칩용은 얼굴이 더 크게 보이는 컷을 따로 씁니다. */
const CHIP_AVATARS = {
  yabes:  'assets/yabes-avatar-chip.png?v=20261128p',
  jarvis: 'assets/jarvis-avatar-chip.png?v=20261128p'
};

function chipAvatarImg(id) {
  const src = CHIP_AVATARS[id];
  if (!src) return null;
  const img = document.createElement('img');
  img.className = 'chip-avatar';
  img.src = src;
  img.alt = '';
  img.width = 18;
  img.height = 18;
  img.loading = 'lazy';
  img.decoding = 'async';
  return img;
}

function paintAvatar(el, id, emoji) {
  const src = AVATARS[id];
  el.textContent = '';
  if (src) {
    el.classList.add('has-img');
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'lazy';
    el.appendChild(img);
  } else {
    el.textContent = emoji || '';
  }
}

const ROOMS = {
  meeting: { name: '대회의실', emoji: '🏛️', on: 2 },
  command: { name: '지휘실',   emoji: '🎯', on: 6 },
  lounge:  { name: '라운지',   emoji: '☕', on: 3 }
};

const STAFF = [
  {
    id: 'mom',  name: '엄마', emoji: '🌷', role: '가족', state: '대기 중', cls: '',
    note: '가족 대화방에서 이야기하고, 궁금한 건 자비스에게 물어봐요.'
  },
  {
    id: 'dad',  name: '아빠', emoji: '🌳', role: '가족', state: '대기 중', cls: '',
    note: '가족 대화방에서 이야기하고, 궁금한 건 자비스에게 물어봐요.'
  },
  {
    id: 'bro',  name: '동생', emoji: '🐣', role: '가족', state: '대기 중', cls: '',
    note: '가족 대화방에서 이야기하고, 궁금한 건 자비스에게 물어봐요.'
  },
  { id: 'jarvis', name: '자비스',     emoji: '🤵', role: '메인 비서', state: '대기 중', cls: '',
    avatar: 'assets/jarvis-avatar.jpg?v=20261128p',
    note: '일 지휘 · 보고 · 일정 관리. 비서실 전체를 봐요.' },
  { id: 'moontwo', name: '문투',      emoji: '🤖', role: '서브 비서 · 보조', state: '대기 중', cls: '',
    note: '서브폰에서 대장님을 도와요. @문투로 부르면 바로 달려와요.' },
  { id: 'trial',  name: '체험단비서', emoji: '🛍️', role: '체험단', state: '작업 중', cls: 'busy',
    note: '5개 사 공고를 훑고 조건 맞는 것만 신청해요.' },
  { id: 'gift',   name: '경품비서',   emoji: '🎁', role: '경품', state: '대기 중', cls: '',
    note: '매일 응모 사이트 3곳을 돌며 응모해요.' },
  { id: 'cal',    name: '일정비서',   emoji: '📅', role: '일정', state: '대기 중', cls: '',
    note: '타임트리 2중대 일정을 캘린더에 옮겨요.' },
  { id: 'review', name: '리뷰비서',   emoji: '⭐', role: '리뷰', state: '대기 중', cls: '',
    note: '사진 오면 쿠팡 포토 리뷰를 대신 올려요.' }
];

const SEED_TASKS = [
  { id: 't1', title: '체험단 5개사 순회 신청', meta: '매일 오전·저녁', done: false,
    tags: ['CJ온스타일', '롯데ON', '무신사', '11번가', '카카오'] },
  { id: 't2', title: '경품 3곳 매일 응모', meta: '매일 14:30', done: false,
    tags: ['핫딜헌터', '딸깍경품소식', '공공기관'] },
  { id: 't3', title: '인스타 @jarvis_moon90 교류 20개', meta: '매일 11:00', done: false,
    tags: ['좋아요', '댓글', '팔로우'] },
  { id: 't4', title: '타임트리 2중대 일정 동기화', meta: '매일 15:00', done: false,
    tags: ['변동 있을 때만 알림'] },
  { id: 't5', title: '쿠팡 포토 리뷰 등록', meta: '사진 오면 바로', done: false,
    tags: ['리뷰', '사진'] },
  { id: 't6', title: '하루 종합 보고', meta: '매일 21:50', done: false,
    tags: ['신청·당첨 결과'] }
];

const WELCOME = {
  command: [
    { sender: 'jarvis', text: '대장님, 비서실 문 열었어요. @체험단비서 처럼 이름을 부르면 그 비서가 바로 달려갑니다.', off: 6 },
    { sender: 'jarvis', text: '가족은 이 링크만 열면 돼요. 아래 발신에서 자기 이름(엄마·아빠·동생)을 고르면 그 이름으로 말합니다.', off: 5 },
    { sender: 'jarvis', text: '오늘 일은 작업실에 모아 뒀고, DB가 연결돼 있어서 가족 모두가 같은 대화를 실시간으로 봐요.', off: 4 }
  ],
  meeting: [
    { sender: 'jarvis', text: '대회의실이에요. 큰일은 여기 앉아서 같이 정해요.', off: 8 }
  ],
  lounge: [
    { sender: 'gift', text: '라운지에서 잠깐 쉬다 가세요 ☕ 응모는 제가 돌리고 있을게요.', off: 9 }
  ]
};

const STORE_KEY = 'jarvisOffice.v1';
const CHAT_KEY = 'jarvisOffice.chat.v1';

/* ───────── 상태 ───────── */

const state = {
  config: { dbUrl: '' },
  ui: { tab: 'map', style: 'clay', motion: true, room: 'command', sender: 'yabes' },
  tasks: [],
  memos: [],
  chat: { meeting: [], command: [], lounge: [] },
  connected: false
};

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));

/* ───────── 저장/불러오기 ───────── */

function safeParse(raw, fallback) {
  try { const v = JSON.parse(raw); return (v && typeof v === 'object') ? v : fallback; }
  catch (e) { return fallback; }
}

function load() {
  const saved = safeParse(localStorage.getItem(STORE_KEY), {});
  if (saved.config && typeof saved.config.dbUrl === 'string') state.config.dbUrl = saved.config.dbUrl;
  if (!state.config.dbUrl) state.config.dbUrl = DEFAULT_DB_URL;
  if (saved.ui) Object.assign(state.ui, saved.ui);
  if (Array.isArray(saved.tasks) && saved.tasks.length) state.tasks = saved.tasks;
  else state.tasks = SEED_TASKS.map(t => Object.assign({}, t, { tags: t.tags.slice() }));
  state.memos = Array.isArray(saved.memos) ? saved.memos : [];

  const chat = safeParse(localStorage.getItem(CHAT_KEY), {});
  Object.keys(ROOMS).forEach(room => {
    if (Array.isArray(chat[room])) state.chat[room] = chat[room];
  });
  seedWelcome();
}

function seedWelcome() {
  const now = Date.now();
  Object.keys(WELCOME).forEach(room => {
    if (state.chat[room] && state.chat[room].length) return;
    state.chat[room] = WELCOME[room].map((m, i) => {
      const s = SENDER_BY_ID[m.sender];
      return {
        id: 'seed-' + room + '-' + i,
        sender: s.id, name: s.name, role: s.role, emoji: s.emoji,
        text: m.text,
        ts: now - m.off * 60 * 1000
      };
    });
  });
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      config: state.config,
      ui: state.ui,
      tasks: state.tasks,
      memos: state.memos
    }));
  } catch (e) { /* 저장 공간 부족 등은 조용히 무시 */ }
}

function saveChat() {
  try { localStorage.setItem(CHAT_KEY, JSON.stringify(state.chat)); }
  catch (e) { /* 무시 */ }
}

/* ───────── 공통 UI ───────── */

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function fmtTime(ts) {
  const d = new Date(ts || Date.now());
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function fmtDate(ts) {
  const d = new Date(ts || Date.now());
  return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + fmtTime(ts);
}

/* ───────── 탭 ───────── */

function switchTab(tab) {
  state.ui.tab = tab;
  $$('.tab').forEach(btn => {
    const on = btn.dataset.tab === tab;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $$('.panel').forEach(p => p.classList.add('hidden'));
  const panel = $('#panel-' + tab);
  if (panel) panel.classList.remove('hidden');
  save();
  if (tab === 'chat') {
    renderChat();
    requestAnimationFrame(() => {
      const box = $('#messages');
      if (box) box.scrollTop = box.scrollHeight;
    });
  }
  if (tab === 'map') {
    // 지도로 돌아올 때 화면이 중간에 걸리지 않게
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

/* ───────── 오피스 맵 ───────── */

function applyMapUI() {
  const stage = $('#mapStage');
  stage.classList.toggle('style-clay', state.ui.style === 'clay');
  stage.classList.toggle('style-basic', state.ui.style !== 'clay');
  stage.classList.toggle('moving', !!state.ui.motion);

  $$('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.style === state.ui.style));

  const mBtn = $('#motionBtn');
  mBtn.classList.toggle('active', !!state.ui.motion);
  mBtn.setAttribute('aria-pressed', state.ui.motion ? 'true' : 'false');
  mBtn.textContent = state.ui.motion ? '✨ 움직임 ON' : '💤 움직임 OFF';
}

function setStyle(style) {
  state.ui.style = style === 'basic' ? 'basic' : 'clay';
  applyMapUI();
  save();
}

function toggleMotion() {
  state.ui.motion = !state.ui.motion;
  applyMapUI();
  save();
}

/* ───────── 회의실 ───────── */

function goRoom(room, senderId) {
  if (!ROOMS[room]) room = 'command';
  state.ui.room = room;
  if (senderId) state.ui.sender = senderId;

  $$('.room-tab').forEach(b => b.classList.toggle('active', b.dataset.room === room));
  const info = ROOMS[room];
  $('#roomTitle').textContent = info.emoji + ' ' + info.name;
  $('#roomOn').textContent = 'ON ' + info.on + '명';

  renderSenders();
  closeChipPanels();
  renderChat();
  switchTab('chat');
  fetchRoom(room);
  startLive(room);
  save();
}

function renderSenders() {
  const box = $('#senderChips');
  box.innerHTML = '';
  SENDERS.forEach(s => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sender-chip' + (s.id === state.ui.sender ? ' active' : '');
    b.dataset.sender = s.id;
    const src = CHIP_AVATARS[s.id];
    if (src) {
      b.classList.add('has-avatar');
      b.appendChild(chipAvatarImg(s.id));
      const label = document.createElement('span');
      label.textContent = s.short || s.name;
      b.appendChild(label);
    } else {
      b.textContent = s.emoji + ' ' + (s.short || s.name);
    }
    box.appendChild(b);
  });

  const mBox = $('#mentionChips');
  mBox.innerHTML = '';
  const first = document.createElement('button');
  first.type = 'button';
  first.className = 'mention-chip';
  first.textContent = '@all';
  first.dataset.mention = '@all';
  mBox.appendChild(first);
  SENDERS.forEach(s => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mention-chip';
    b.dataset.mention = '@' + s.name;
    const src = CHIP_AVATARS[s.id];
    if (src) {
      b.classList.add('has-avatar');
      b.appendChild(chipAvatarImg(s.id));
      const label = document.createElement('span');
      label.textContent = '@' + s.name;
      b.appendChild(label);
    } else {
      b.textContent = '@' + s.name;
    }
    mBox.appendChild(b);
  });

  renderSenderToggle();
  syncTopbarHeight();
}

/* ───────── 접이식 칩 패널 (내 이름 / 멘션) ───────── */

const CHIP_PANELS = {
  sender:  { btn: '#senderToggle',  panel: '#senderPanel' },
  mention: { btn: '#mentionToggle', panel: '#mentionPanel' }
};

/* 입력창 위 배지에 지금 고른 내 이름을 그대로 보여 줍니다. */
function renderSenderToggle() {
  const value = $('#senderToggleValue');
  const btn = $('#senderToggle');
  if (!value || !btn) return;

  const s = SENDER_BY_ID[state.ui.sender] || SENDERS[0];
  value.textContent = '';
  if (CHIP_AVATARS[s.id]) {
    value.appendChild(chipAvatarImg(s.id));
  } else {
    const emoji = document.createElement('span');
    emoji.className = 'toggle-emoji';
    emoji.textContent = s.emoji;
    value.appendChild(emoji);
  }
  const name = document.createElement('span');
  name.className = 'toggle-name';
  name.textContent = s.short || s.name;
  value.appendChild(name);
  btn.setAttribute('aria-label', '내 이름: ' + s.name + ' — 눌러서 바꾸기');
}

/* which: 'sender' | 'mention' | null(모두 접기) */
function setChipPanel(which) {
  Object.keys(CHIP_PANELS).forEach(key => {
    const btn = $(CHIP_PANELS[key].btn);
    const panel = $(CHIP_PANELS[key].panel);
    if (!btn || !panel) return;
    const open = key === which;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
}

function toggleChipPanel(which) {
  const btn = $(CHIP_PANELS[which].btn);
  const open = !!btn && btn.getAttribute('aria-expanded') === 'true';
  setChipPanel(open ? null : which);
}

function closeChipPanels() { setChipPanel(null); }

/* 상단 헤더 높이가 바뀌어도 탭이 겹치지 않게 sticky 위치를 맞춥니다. */
function syncTopbarHeight() {
  const bar = document.querySelector('.topbar');
  if (!bar) return;
  const h = Math.round(bar.getBoundingClientRect().height);
  if (h > 0) document.documentElement.style.setProperty('--topbar-h', h + 'px');
}

function messageEl(m) {
  const wrap = document.createElement('div');
  const meSender = SENDER_BY_ID[state.ui.sender];
  const me = m.sender === state.ui.sender && !!(meSender && meSender.human);
  wrap.className = 'msg' + (me ? ' me' : '') + (m.sender === 'jarvis' ? ' jarvis' : '');

  const sender = SENDER_BY_ID[m.sender] || { emoji: '🙂', name: m.name || '알 수 없음', role: '' };
  const av = document.createElement('div');
  av.className = 'avatar a-' + (m.sender || 'unknown');
  paintAvatar(av, m.sender, sender.emoji);

  const body = document.createElement('div');
  body.className = 'msg-body';

  const meta = document.createElement('div');
  meta.className = 'msg-meta';
  const who = document.createElement('span');
  who.className = 'who';
  who.textContent = m.name || sender.name;
  meta.appendChild(who);
  if (m.role) {
    const role = document.createElement('span');
    role.className = 'role';
    role.textContent = m.role;
    meta.appendChild(role);
  }
  const time = document.createElement('span');
  time.textContent = fmtTime(m.ts);
  meta.appendChild(time);

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = m.text;   // 항상 텍스트로만 (HTML 주입 방지)

  body.appendChild(meta);
  body.appendChild(bubble);
  wrap.appendChild(av);
  wrap.appendChild(body);
  return wrap;
}

function renderChat() {
  const room = state.ui.room;
  const list = (state.chat[room] || []).slice().sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const box = $('#messages');
  box.innerHTML = '';
  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = '아직 대화가 없어요.\n첫마디를 남겨 보세요.';
    box.appendChild(empty);
  } else {
    list.forEach(m => box.appendChild(messageEl(m)));
  }
  updateSyncNote();
}

function updateSyncNote() {
  $('#syncNote').textContent = state.connected && dbBase()
    ? '실시간 연결 · 가족 모두와 함께 보여요'
    : '로컬 모드 · 이 기기에만 저장돼요';
}

function autoGrow(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 112) + 'px';
}

async function sendMessage(text) {
  const room = state.ui.room;
  const sender = SENDER_BY_ID[state.ui.sender] || SENDERS[0];
  const msg = {
    sender: sender.id, name: sender.name, role: sender.role, emoji: sender.emoji,
    text: text, ts: Date.now()
  };
  const tempId = 'tmp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  state.chat[room] = (state.chat[room] || []).concat([Object.assign({ id: tempId }, msg)]);
  renderChat();
  const box = $('#messages');
  box.scrollTop = box.scrollHeight;

  if (!(dbBase())) {
    saveChat();
    return;
  }

  try {
    const res = await fbFetch(DB_ROOT + '/rooms/' + room + '.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(msg)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const out = await res.json();
    const key = out && out.name;
    state.chat[room] = (state.chat[room] || []).map(m => (m.id === tempId && key) ? Object.assign({}, m, { id: key }) : m);
    renderChat();
    saveChat();
    if (!state.connected) {
      setConnected(true, '연결됐어요! 가족 모두가 같은 대화를 봐요.', 'ok');
      startLive(room);
    }
  } catch (e) {
    state.chat[room] = (state.chat[room] || []).filter(m => m.id !== tempId);
    renderChat();
    toast('전송 실패 — 연결을 확인해 주세요');
    const input = $('#chatInput');
    input.value = text;
    autoGrow(input);
  }
}

/* ───────── Firebase (Realtime Database REST) ───────── */

function dbBase() {
  const url = (state.config.dbUrl || '').trim().replace(/\/+$/, '');
  return url || '';
}

function normalizeUrl(url) {
  let u = String(url || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  u = u.replace(/\/+$/, '');
  return u;
}

function fbFetch(path, opts) {
  const o = Object.assign({ cache: 'no-store' }, opts || {});
  return fetch(dbBase() + path, o);
}

function setConnected(on, message, kind) {
  state.connected = !!on;
  const badge = $('#connBadge');
  badge.classList.toggle('online', state.connected);
  badge.textContent = state.connected ? '🟢 실시간 연결' : '로컬 모드';
  const msg = $('#connMsg');
  if (msg && message) {
    msg.textContent = message;
    msg.className = 'conn-msg' + (kind ? ' ' + kind : '');
  }
  updateSyncNote();
}

async function checkDb(base) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 14000);
  try {
    const res = await fetch(base + DB_ROOT + '/ping.json', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ts: Date.now() }),
      signal: ctrl.signal,
      cache: 'no-store'
    });
    if (!res.ok) {
      const err = new Error('HTTP ' + res.status);
      err.status = res.status;
      throw err;
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e };
  } finally {
    clearTimeout(timer);
  }
}

function connErrorText(e) {
  if (!e) return '연결하지 못했어요.';
  if (e.name === 'AbortError') return '응답이 없어요. 주소가 맞는지 확인해 주세요.';
  if (e.status === 401 || e.status === 403) return 'DB 규칙이 막고 있어요. 규칙을 테스트 모드나 아래 예시로 바꿔 주세요.';
  if (e.status === 404) return 'DB를 찾지 못했어요. 주소(…firebaseio.com)를 다시 확인해 주세요.';
  if (e.status) return '연결 오류 (' + e.message + '). 잠시 뒤 다시 시도해 주세요.';
  return '주소 또는 네트워크를 확인해 주세요 (CORS·오타일 수 있어요).';
}

async function connectDb(opts) {
  const manual = !!(opts && opts.manual);
  const quiet = !!(opts && opts.quiet);
  const base = dbBase();
  if (!base) {
    setConnected(false, '아직 연결되지 않았어요.', '');
    return false;
  }
  const result = await checkDb(base);
  if (result.ok) {
    setConnected(true, '연결됐어요! 회의실 대화가 실시간으로 같이 보여요.', 'ok');
    fetchRoom(state.ui.room);
    startLive(state.ui.room);
    if (manual) toast('실시간 연결 완료');
    return true;
  }
  if (quiet) {
    setConnected(false, '연결 확인 중… 잠시만요.', '');
    return false;
  }
  setConnected(false, connErrorText(result.error), 'err');
  if (manual) toast('연결하지 못했어요');
  return false;
}

/* 첫 연결이 느릴 때(모바일 첫 로딩·전파 지연) 저절로 몇 번 더 시도한다. */
function autoConnect(attempt) {
  connectDb({ manual: false, quiet: attempt < 2 }).then(ok => {
    if (!ok && attempt < 2) setTimeout(() => autoConnect(attempt + 1), 4000);
  });
}

let es = null;
let pollTimer = null;
let fetchTimer = null;

function stopLive() {
  if (es) { try { es.close(); } catch (e) { /* 무시 */ } es = null; }
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
}

function startPolling(room) {
  if (pollTimer) return;
  pollTimer = setInterval(() => fetchRoom(room), 5000);
}

function startLive(room) {
  stopLive();
  if (!dbBase()) return;
  const url = dbBase() + DB_ROOT + '/rooms/' + room + '.json';
  try {
    if (typeof EventSource === 'undefined') { startPolling(room); return; }
    es = new EventSource(url);
    const onEvent = () => scheduleFetch(room);
    es.addEventListener('put', onEvent);
    es.addEventListener('patch', onEvent);
    es.onopen = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };
    es.onerror = () => {
      // 자동 재연결이 계속 실패하면 5초 폴링으로 전환
      if (es && es.readyState === 2) {
        try { es.close(); } catch (e) { /* 무시 */ }
        es = null;
        startPolling(room);
      }
    };
  } catch (e) {
    startPolling(room);
  }
}

function scheduleFetch(room) {
  if (fetchTimer) return;
  fetchTimer = setTimeout(() => {
    fetchTimer = null;
    fetchRoom(room);
  }, 250);
}

function mergeServer(room, data) {
  const list = [];
  if (data && typeof data === 'object') {
    Object.keys(data).forEach(key => {
      const v = data[key];
      if (!v || typeof v !== 'object' || typeof v.text !== 'string') return;
      list.push({
        id: key,
        sender: v.sender || 'jarvis',
        name: v.name || (SENDER_BY_ID[v.sender] ? SENDER_BY_ID[v.sender].name : '비서'),
        role: v.role || '',
        emoji: v.emoji || '',
        text: v.text,
        ts: Number(v.ts) || 0
      });
    });
  }
  list.sort((a, b) => (a.ts || 0) - (b.ts || 0));

  // 아직 서버에 안 올라간 내 메시지는 남겨 둔다
  const pending = (state.chat[room] || []).filter(m => String(m.id).indexOf('tmp-') === 0);
  const seen = {};
  list.forEach(m => { seen[m.text + '|' + m.ts] = true; });
  const keep = pending.filter(m => !seen[m.text + '|' + m.ts]);

  state.chat[room] = list.concat(keep).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  saveChat();
  if (state.ui.tab === 'chat' && state.ui.room === room) {
    renderChat();
    const box = $('#messages');
    box.scrollTop = box.scrollHeight;
  }
}

async function fetchRoom(room) {
  if (!dbBase()) return;
  try {
    const res = await fbFetch(DB_ROOT + '/rooms/' + room + '.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (room !== state.ui.room) return;
    mergeServer(room, data);
  } catch (e) {
    // 조용히 넘어가고 다음 폴링에서 재시도
  }
}

/* ───────── 작업실 ───────── */

function renderTasks() {
  const box = $('#taskList');
  box.innerHTML = '';
  const list = state.tasks.slice().sort((a, b) => Number(a.done) - Number(b.done));
  if (!list.length) {
    box.innerHTML = '<div class="empty-note">아직 작업이 없어요. 아래에 추가해 보세요.</div>';
  }
  list.forEach(t => {
    const card = document.createElement('div');
    card.className = 'task' + (t.done ? ' done' : '');
    card.dataset.id = t.id;

    const check = document.createElement('button');
    check.type = 'button';
    check.className = 'check';
    check.textContent = '✓';
    check.setAttribute('aria-label', t.done ? '완료 취소' : '완료 처리');
    check.dataset.act = 'toggle';

    const main = document.createElement('div');
    main.className = 'task-main';
    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = t.title;
    main.appendChild(title);

    const meta = document.createElement('div');
    meta.className = 'task-meta';
    if (t.meta) {
      const m = document.createElement('span');
      m.className = 'tag run';
      m.textContent = '⏰ ' + t.meta;
      meta.appendChild(m);
    }
    (t.tags || []).forEach(tag => {
      const el = document.createElement('span');
      el.className = 'tag';
      el.textContent = tag;
      meta.appendChild(el);
    });
    main.appendChild(meta);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'task-del';
    del.textContent = '✕';
    del.setAttribute('aria-label', '작업 삭제');
    del.dataset.act = 'delete';

    card.appendChild(check);
    card.appendChild(main);
    card.appendChild(del);
    box.appendChild(card);
  });
  $('#taskCount').textContent = state.tasks.filter(t => !t.done).length + '개 진행';
}

/* ───────── 비서현황 ───────── */

function renderStaff() {
  const box = $('#staffList');
  box.innerHTML = '';
  STAFF.forEach(s => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'staff';
    card.dataset.staff = s.id;

    const av = document.createElement('span');
    av.className = 'staff-avatar' + (s.id === 'jarvis' ? ' main' : '');
    paintAvatar(av, s.id, s.emoji);

    const body = document.createElement('span');
    body.className = 'staff-body';
    const nameRow = document.createElement('span');
    nameRow.className = 'staff-name';
    nameRow.textContent = s.name;
    const role = document.createElement('span');
    role.className = 'staff-role';
    role.textContent = s.role;
    nameRow.appendChild(role);
    const note = document.createElement('span');
    note.className = 'staff-note';
    note.textContent = s.note;
    body.appendChild(nameRow);
    body.appendChild(note);

    const st = document.createElement('span');
    st.className = 'staff-state' + (s.cls ? ' ' + s.cls : '');
    st.textContent = s.state;

    card.appendChild(av);
    card.appendChild(body);
    card.appendChild(st);
    box.appendChild(card);
  });
}

/* ───────── 메모 ───────── */

function renderMemos() {
  const box = $('#memoList');
  box.innerHTML = '';
  const list = state.memos.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
  if (!list.length) {
    box.innerHTML = '<div class="empty-note">아직 메모가 없어요.</div>';
  }
  list.forEach(m => {
    const el = document.createElement('div');
    el.className = 'memo';
    el.dataset.id = m.id;
    const p = document.createElement('p');
    p.textContent = m.text;
    const time = document.createElement('time');
    time.textContent = fmtDate(m.ts);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'memo-del';
    del.textContent = '✕';
    del.setAttribute('aria-label', '메모 삭제');
    del.dataset.act = 'delete';
    el.appendChild(p);
    el.appendChild(time);
    el.appendChild(del);
    box.appendChild(el);
  });
  $('#memoCount').textContent = state.memos.length + '개';
}

/* ───────── 이벤트 연결 ───────── */

function bind() {
  // 탭
  $$('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      if (tab === 'chat') { goRoom(state.ui.room); return; }
      switchTab(tab);
    });
  });

  // 헤더 배지 → 연결 설정
  $('#connBadge').addEventListener('click', () => switchTab('ai'));

  // 맵 스타일 / 움직임
  $$('.seg-btn').forEach(b => b.addEventListener('click', () => setStyle(b.dataset.style)));
  $('#motionBtn').addEventListener('click', toggleMotion);

  // 방 라벨 / 방 카드 / 평면도 방
  $$('.room-label, .room-card, .flat-room').forEach(el => {
    el.addEventListener('click', () => goRoom(el.dataset.room));
  });

  // 회의실 방 탭
  $$('.room-tab').forEach(b => b.addEventListener('click', () => goRoom(b.dataset.room)));

  // 입력창 위 토글 바 — 누르면 칩 목록이 펼쳐지고 다시 누르면 접힘
  $('#senderToggle').addEventListener('click', () => toggleChipPanel('sender'));
  $('#mentionToggle').addEventListener('click', () => toggleChipPanel('mention'));

  // 발신 / 멘션 칩 — 고르면 바로 접힙니다.
  $('#senderChips').addEventListener('click', e => {
    const chip = e.target.closest('.sender-chip');
    if (!chip) return;
    state.ui.sender = chip.dataset.sender;
    renderSenders();
    closeChipPanels();
    save();
  });

  $('#mentionChips').addEventListener('click', e => {
    const chip = e.target.closest('.mention-chip');
    if (!chip) return;
    const input = $('#chatInput');
    const mention = chip.dataset.mention + ' ';
    input.value = input.value ? input.value.replace(/\s+$/, '') + ' ' + mention : mention;
    closeChipPanels();
    input.focus();
    autoGrow(input);
  });

  // 채팅 입력
  const input = $('#chatInput');
  input.addEventListener('input', () => autoGrow(input));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $('#chatForm').requestSubmit();
    }
  });

  $('#chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    autoGrow(input);
    closeChipPanels();
    sendMessage(text);
  });

  // Esc 로 펼쳐 둔 칩 목록을 접습니다.
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeChipPanels();
  });

  window.addEventListener('resize', syncTopbarHeight);
  window.addEventListener('orientationchange', () => setTimeout(syncTopbarHeight, 120));

  // 작업
  $('#taskForm').addEventListener('submit', e => {
    e.preventDefault();
    const field = $('#taskInput');
    const title = field.value.trim();
    if (!title) return;
    state.tasks.unshift({
      id: 'u' + Date.now().toString(36),
      title: title,
      meta: '',
      tags: [],
      done: false
    });
    field.value = '';
    renderTasks();
    save();
    toast('작업을 추가했어요');
  });

  $('#taskList').addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = e.target.closest('.task');
    if (!card) return;
    const id = card.dataset.id;
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;
    if (btn.dataset.act === 'toggle') {
      task.done = !task.done;
      renderTasks();
      save();
      if (task.done) toast('완료로 옮겼어요');
    } else if (btn.dataset.act === 'delete') {
      state.tasks = state.tasks.filter(t => t.id !== id);
      renderTasks();
      save();
      toast('작업을 지웠어요');
    }
  });

  // 비서현황 → 그 비서 이름으로 말 걸기
  $('#staffList').addEventListener('click', e => {
    const card = e.target.closest('.staff');
    if (!card) return;
    goRoom('command', card.dataset.staff);
    toast(SENDER_BY_ID[card.dataset.staff].name + '에게 말을 걸어 보세요');
  });

  // 메모
  $('#memoForm').addEventListener('submit', e => {
    e.preventDefault();
    const field = $('#memoInput');
    const text = field.value.trim();
    if (!text) return;
    state.memos.push({ id: 'm' + Date.now().toString(36), text: text, ts: Date.now() });
    field.value = '';
    renderMemos();
    save();
    toast('메모를 저장했어요');
  });

  $('#memoList').addEventListener('click', e => {
    const btn = e.target.closest('[data-act="delete"]');
    if (!btn) return;
    const item = e.target.closest('.memo');
    if (!item) return;
    state.memos = state.memos.filter(m => m.id !== item.dataset.id);
    renderMemos();
    save();
    toast('메모를 지웠어요');
  });

  // 연결 설정
  $('#saveDbBtn').addEventListener('click', async () => {
    const url = normalizeUrl($('#dbUrl').value);
    state.config.dbUrl = url;
    $('#dbUrl').value = url;
    save();
    if (!url) {
      stopLive();
      setConnected(false, '주소를 지웠어요. 로컬 모드로 돌아갑니다.', '');
      toast('로컬 모드로 전환');
      return;
    }
    setConnected(false, '연결 확인 중…', '');
    await connectDb({ manual: true });
  });

  $('#testDbBtn').addEventListener('click', async () => {
    const url = normalizeUrl($('#dbUrl').value);
    if (!url) { toast('먼저 DB 주소를 넣어 주세요'); return; }
    if (!state.config.dbUrl) { state.config.dbUrl = url; save(); }
    setConnected(false, '연결 확인 중…', '');
    await connectDb({ manual: true });
  });

  $('#clearDbBtn').addEventListener('click', () => {
    state.config.dbUrl = '';
    $('#dbUrl').value = '';
    save();
    stopLive();
    setConnected(false, '연결을 해제했어요. 로컬 모드로 저장됩니다.', '');
    toast('연결 해제');
  });

  // 다른 탭/화면으로 돌아왔을 때 새로 읽기
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') fetchRoom(state.ui.room);
  });
}

/* ───────── 입장 잠금 ───────── */

/* 화면에는 암호 평문 대신 SHA-256 해시만 둔다. (salt + 암호) */
const GATE_KEY = 'jarvisOffice.gate.v1';
const GATE_SALT = 'jfo-gate-v1:';
const GATE_HASH = 'fe0b6a435d455471b2515f29bea92d3b45767edb7e96457a0350941cf8ed9e33';

/* SHA-256 (파일:// 이나 crypto.subtle 없는 환경에서도 검증되도록 직접 구현) */
function sha256Hex(str) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const rr = (v, a) => (v >>> a) | (v << (32 - a));
  const bytes = [];
  const utf8 = unescape(encodeURIComponent(String(str)));
  for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  bytes.push(0, 0, 0, 0,
    (bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Array(64);

  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i++) {
      const p = off + i * 4;
      w[i] = (bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map(x => ('00000000' + (x >>> 0).toString(16)).slice(-8)).join('');
}

function gatePassed() {
  try { return localStorage.getItem(GATE_KEY) === GATE_HASH; } catch (e) { return false; }
}

function gateOpen() {
  document.documentElement.classList.add('unlocked');
  const gate = $('#gate');
  if (gate) gate.setAttribute('hidden', 'hidden');
}

function bindGate() {
  const form = $('#gateForm');
  const input = $('#gateInput');
  const msg = $('#gateMsg');
  if (!form || !input) return;
  let tries = 0;

  setTimeout(() => { try { input.focus(); } catch (e) { /* 무시 */ } }, 250);

  input.addEventListener('input', () => {
    if (msg && msg.textContent) { msg.textContent = ''; msg.className = 'gate-msg'; }
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const pw = (input.value || '').trim().toLowerCase();
    if (!pw) {
      msg.textContent = '암호를 입력해 주세요.';
      msg.className = 'gate-msg err';
      input.focus();
      return;
    }
    if (sha256Hex(GATE_SALT + pw) === GATE_HASH) {
      try { localStorage.setItem(GATE_KEY, GATE_HASH); } catch (e2) { /* 저장 못 해도 이번 방문은 열림 */ }
      input.value = '';
      msg.textContent = '들어갑니다…';
      msg.className = 'gate-msg ok';
      gateOpen();
      boot();
      return;
    }
    tries += 1;
    msg.textContent = tries >= 3
      ? '암호가 맞지 않아요. 가족에게 다시 확인해 보세요.'
      : '암호가 맞지 않아요. 다시 입력해 주세요.';
    msg.className = 'gate-msg err';
    const card = $('.gate-card');
    if (card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
    input.value = '';
    input.focus();
  });
}

/* ───────── 시작 ───────── */

function init() {
  const firstVisit = !localStorage.getItem(STORE_KEY);
  load();
  applyMapUI();
  renderSenders();
  syncTopbarHeight();
  renderTasks();
  renderStaff();
  renderMemos();

  // 저장된 탭/방 상태 복원
  const tab = state.ui.tab || 'map';
  if (!ROOMS[state.ui.room]) state.ui.room = 'command';
  goRoom(state.ui.room, state.ui.sender);
  switchTab(tab === 'chat' ? 'chat' : tab);

  bind();

  $('#dbUrl').value = state.config.dbUrl || '';
  if (state.config.dbUrl) {
    setConnected(false, '가족 비서실에 연결하는 중…', '');
    autoConnect(0);
  } else {
    setConnected(false, '아직 연결되지 않았어요. 주소를 넣으면 가족과 실시간으로 같이 써요.', '');
  }

  if (firstVisit) toast('회의실 발신에서 내 이름(엄마·아빠·동생)을 먼저 골라 주세요');
}

function boot() {
  if (boot.done) return;
  boot.done = true;
  init();
}

if (gatePassed()) {
  gateOpen();
  boot();
} else {
  // 앞선 방문 흔적이 남아 있어도 해시가 다르면 다시 잠근다.
  document.documentElement.classList.remove('unlocked');
  bindGate();
}
