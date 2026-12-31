/** 손님 화면: 프레임 선택 → 4컷 촬영 → 확인 → 인쇄 */
const $ = id => document.getElementById(id);
const settings = loadSettings();
const profile = activeProfile(settings);
const video = $('video');
const live = { frames: [], design: null, shots: [null, null, null, null], filter: 'none', stream: null, blob: null };
let screenName = 'home';
let run = 0; // 화면을 떠나면 올라가서, 진행 중이던 카운트다운과 그리기를 멈춘다
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ==================== 화면 이동 ====================
const IDLE = { pick: 90, shoot: 180, review: 180, done: 180 }; // 초. 손님이 떠나면 사진을 지우고 처음으로
let idleLeft = 0;
function show(name) {
  run++;
  screenName = name;
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== 'screen-' + name; });
  idleLeft = IDLE[name] || 0;
  if (name !== 'shoot') stopCamera();
}
document.addEventListener('pointerdown', () => { idleLeft = IDLE[screenName] || 0; }, true);
setInterval(() => {
  if (!IDLE[screenName] || document.hidden) return;
  idleLeft--;
  const text = idleLeft <= 20 ? `${Math.max(0, idleLeft)}초 뒤 처음으로 돌아갑니다` : '';
  $('idleNote').textContent = text;
  $('doneNote').textContent = text;
  if (idleLeft <= 0) goHome();
}, 1000);

function goHome() {
  live.shots = [null, null, null, null];
  live.filter = 'none';
  live.blob = null;
  clearPrint();
  const c = $('resultCanvas');
  c.width = c.height = 1;
  $('shotRow').replaceChildren();
  $('retakeGrid').replaceChildren();
  show('home');
}
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', goHome));

// 관리자 화면은 왼쪽 위 표시를 1.5초 누르면 열린다
let holdTimer = 0;
const hold = $('adminHold');
hold.addEventListener('pointerdown', () => { holdTimer = setTimeout(() => { location.href = 'admin.html'; }, 1500); });
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => hold.addEventListener(t, () => clearTimeout(holdTimer)));
hold.addEventListener('contextmenu', e => e.preventDefault());

// 화면이 저절로 꺼지지 않게 한다 (지원하는 기기에서만)
async function keepAwake() {
  try { if (navigator.wakeLock && !document.hidden) await navigator.wakeLock.request('screen'); } catch (e) { /* 배터리 절약 중이면 거절될 수 있다 */ }
}
document.addEventListener('visibilitychange', keepAwake);

// ==================== 프레임 ====================
function thumb(st, scale) {
  const c = document.createElement('canvas');
  renderSheet(c, st, profile, { placeholder: 'sample', scale, cutLine: false });
  return c;
}
async function loadGuestFrames() {
  const list = guestFrames(settings);
  if (!list.length) list.push({ id: PRESETS[0].id, name: PRESETS[0].label, raw: PRESETS[0].design });
  live.frames = await Promise.all(list.map(async f => {
    const st = await hydrateDesign(f.raw);
    await ensureFonts(st);
    return { ...f, st };
  }));
  $('homePrints').replaceChildren(...live.frames.slice(0, 2).map(f => thumb(f.st, 0.55)));
  $('frameGrid').replaceChildren(...live.frames.map(f => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'frame-card';
    b.dataset.id = f.id;
    const name = document.createElement('span');
    name.textContent = f.name;
    b.append(thumb(f.st, 0.4), name);
    b.addEventListener('click', () => pick(f));
    return b;
  }));
  pick(live.frames[0]);
}
function pick(f) {
  live.design = f.st;
  document.querySelectorAll('.frame-card').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === f.id));
}
$('btnStart').addEventListener('click', () => { beep(1, 0); keepAwake(); show('pick'); });
$('btnPickNext').addEventListener('click', () => openShoot([0, 1, 2, 3]));

// ==================== 소리 ====================
let audio = null;
function beep(freq, volume = 0.15, length = 0.12) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(volume, audio.currentTime);
    g.gain.linearRampToValueAtTime(0, audio.currentTime + length);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + length);
  } catch (e) { /* 소리가 없어도 촬영은 된다 */ }
}

// ==================== 카메라 ====================
let targets = [];
function slotSize() {
  const g = sheetGeometry(live.design, profile, true);
  const s = g.metrics.slots[0];
  return { w: s.w * g.s, h: s.h * g.s };
}
function stopCamera() {
  if (live.stream) live.stream.getTracks().forEach(t => t.stop());
  live.stream = null;
  video.srcObject = null;
}
function cameraMessage(err) {
  if (!navigator.mediaDevices) return '카메라는 https 주소에서만 켜집니다. 올려 둔 웹 주소로 열어 주세요.';
  if (err.name === 'NotAllowedError') return '카메라 사용이 꺼져 있습니다. 설정에서 이 웹사이트의 카메라를 허용해 주세요.';
  if (err.name === 'NotFoundError') return '카메라를 찾지 못했습니다.';
  if (err.name === 'NotReadableError') return '다른 앱이 카메라를 쓰고 있습니다. 그 앱을 닫고 다시 시도해 주세요.';
  return '카메라를 켜지 못했습니다. 다시 시도해 주세요.';
}
async function startCamera() {
  const mine = run;
  $('camError').hidden = true;
  $('btnShoot').disabled = true;
  stopCamera();
  try {
    if (!navigator.mediaDevices) throw new Error('insecure');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false, video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1440 } }
    });
    if (mine !== run) { stream.getTracks().forEach(t => t.stop()); return; }
    live.stream = stream;
    // 전화나 다른 앱 때문에 카메라가 끊기면 알려 준다
    stream.getVideoTracks()[0].addEventListener('ended', () => {
      if (live.stream === stream) { run++; showCameraError(new Error('ended')); }
    });
    video.srcObject = stream;
    video.classList.toggle('mirror', settings.mirrorPreview);
    await video.play();
    if (mine === run) $('btnShoot').disabled = false;
  } catch (err) {
    if (mine === run) showCameraError(err);
  }
}
function showCameraError(err) {
  $('count').textContent = '';
  $('camErrorText').textContent = cameraMessage(err);
  $('camError').hidden = false;
  $('btnShoot').hidden = false;
  $('btnShoot').disabled = true;
}
$('btnCamRetry').addEventListener('click', startCamera);

function openShoot(which) {
  targets = which;
  if (which.length === 4) live.shots = [null, null, null, null];
  show('shoot');
  const s = slotSize();
  $('screen-shoot').style.setProperty('--ar', (s.w / s.h).toFixed(4));
  $('count').textContent = '';
  $('btnShoot').hidden = false;
  $('btnShoot').textContent = which.length === 4 ? '촬영 시작' : `${which[0] + 1}번 컷 찍기`;
  $('btnUsePhotos').textContent = which.length === 4 ? '사진 4장 고르기' : '사진 고르기';
  $('shootTitle').textContent = '자리를 잡아 주세요';
  drawShotRow(-1);
  startCamera();
}
function drawShotRow(now) {
  $('shotRow').replaceChildren(...live.shots.map((c, i) => {
    const d = document.createElement('div');
    d.className = 'shot' + (i === now ? ' now' : '');
    if (c) d.append(copyOf(c, 200)); else d.textContent = i + 1;
    return d;
  }));
}
function copyOf(src, w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = Math.round(w * src.height / src.width);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c;
}

// 원본에서 사진 칸 비율만큼 가운데를 잘라 낸다 (촬영 화면에 보이던 범위와 같다)
function cropToSlot(src, sw, sh, mirror) {
  const s = slotSize();
  const k = Math.min(sw / s.w, sh / s.h);
  const w = s.w * k, h = s.h * k;
  const out = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * out);
  c.height = Math.round(h * out);
  const ctx = c.getContext('2d');
  if (mirror) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, c.width, c.height);
  return c;
}

$('btnShoot').addEventListener('click', async () => {
  const mine = run;
  $('btnShoot').hidden = true;
  for (let n = 0; n < targets.length; n++) {
    const i = targets[n];
    $('shootTitle').textContent = targets.length === 4 ? `${n + 1} / 4` : `${i + 1}번 컷 다시 찍기`;
    drawShotRow(i);
    for (let t = settings.countdown; t > 0; t--) {
      $('count').textContent = t;
      beep(t === 1 ? 1100 : 760);
      await sleep(1000);
      if (mine !== run) return;
    }
    $('count').textContent = '';
    if (!video.videoWidth) { showCameraError(new Error('no frame')); return; }
    live.shots[i] = cropToSlot(video, video.videoWidth, video.videoHeight, settings.mirrorOutput);
    idleLeft = IDLE.shoot;
    beep(420, 0.2, 0.2);
    $('flash').classList.remove('on');
    void $('flash').offsetWidth;
    $('flash').classList.add('on');
    drawShotRow(-1);
    await sleep(900);
    if (mine !== run) return;
  }
  openReview();
});

// 카메라를 못 쓸 때는 사진 앱에서 고른다
$('btnUsePhotos').addEventListener('click', () => { $('filePhotos').multiple = targets.length > 1; $('filePhotos').click(); });
$('filePhotos').addEventListener('change', async e => {
  const files = Array.from(e.target.files).slice(0, targets.length);
  e.target.value = '';
  const mine = run;
  if (files.length < targets.length) {
    if (files.length) $('camErrorText').textContent = `사진 ${targets.length}장을 한 번에 골라 주세요.`;
    return;
  }
  try {
    for (let n = 0; n < files.length; n++) {
      const url = URL.createObjectURL(files[n]);
      const img = new Image();
      img.src = url;
      try { await img.decode(); } finally { URL.revokeObjectURL(url); }
      if (mine !== run) return;
      live.shots[targets[n]] = cropToSlot(img, img.naturalWidth, img.naturalHeight, false);
    }
    openReview();
  } catch (err) {
    $('camErrorText').textContent = '열 수 없는 사진이 있습니다. 다른 사진을 골라 주세요.';
  }
});

// ==================== 확인 / 인쇄 ====================
$('filterRow').replaceChildren(...FILTERS.map(f => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn';
  b.textContent = f.name;
  b.dataset.id = f.id;
  b.addEventListener('click', () => { live.filter = f.id; renderResult(); });
  return b;
}));

function openReview() {
  show('review');
  $('retakeGrid').replaceChildren(...live.shots.map((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'retake';
    const s = document.createElement('span');
    s.textContent = `${i + 1}번`;
    b.append(copyOf(c, 220), s);
    b.addEventListener('click', () => openShoot([i]));
    return b;
  }));
  renderResult();
}

let resultRun = 0;
async function renderResult() {
  const mine = ++resultRun, screen = run;
  const stale = () => mine !== resultRun || screen !== run;
  live.blob = null;
  $('btnPrint').disabled = $('btnSavePhoto').disabled = true;
  $('reviewError').textContent = '';
  $('filterRow').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === live.filter));
  try {
    await ensureFonts(live.design);
    if (stale()) return;
    const c = $('resultCanvas');
    renderSheet(c, live.design, profile, {
      photos: live.shots.map(img => ({ img, offsetX: 0, offsetY: 0, zoom: 1 })),
      filter: live.filter, cutLine: settings.showCutLine, full: true
    });
    const blob = await canvasToBlob(c, 'image/jpeg', 0.95);
    if (stale()) return;
    await preparePrint(blob, profile);
    if (stale()) return;
    live.blob = blob;
    $('btnPrint').disabled = $('btnSavePhoto').disabled = false;
  } catch (err) {
    if (!stale()) $('reviewError').textContent = '사진을 만들지 못했습니다. 필터를 다시 눌러 주세요.';
  }
}

async function doPrint() {
  const blob = live.blob;
  if (!blob) return;
  if (screenName !== 'done') show('done');
  try { await runPrint(blob, profile); } catch (err) { $('doneHint').textContent = '인쇄 창이 열리지 않았습니다. "인쇄 창 다시 열기"를 눌러 주세요.'; }
}
$('btnPrint').addEventListener('click', doPrint);
$('btnPrintAgain').addEventListener('click', doPrint);
$('btnSavePhoto').addEventListener('click', async () => {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  try { await saveBlob(live.blob, `인생내컷_${stamp}.jpg`); } catch (err) { $('reviewError').textContent = '저장하지 못했습니다. 다시 눌러 주세요.'; }
});

// ==================== 시작 ====================
$('boothTitle').textContent = settings.boothTitle.trim() || '인생내컷';
if (profile.printMethod === 'share') document.querySelector('#screen-done h2').textContent = '공유 창에서 "프린트"를 눌러 주세요';
$('btnStart').disabled = true;
loadGuestFrames().finally(() => { $('btnStart').disabled = false; });
