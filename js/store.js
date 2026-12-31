/** 저장소: 프레임과 기기 설정은 이 기기의 브라우저 안에만 저장된다 */
const FRAMES_KEY = 'cp1500_4cut_saved_frames_v1';
const SETTINGS_KEY = 'cp1500_4cut_settings_v1';
const DRAFT_KEY = 'cp1500_4cut_draft_v1';

const PAPER_PRESETS = [
  { name: '엽서 100×148', w: 100, h: 148 },
  { name: 'L 89×119', w: 89, h: 119 },
  { name: '카드 54×86', w: 54, h: 86 }
];

function createProfile(over) {
  return {
    id: 'dev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: '새 기기', paperW: 100, paperH: 148, margin: 2, offsetX: 0, offsetY: 0, printMethod: 'dialog', ...over
  };
}

function readJson(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}

function num(v, min, max, fallback) {
  const n = Number(v);
  return v !== '' && v !== null && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function loadSettings() {
  const s = {
    boothTitle: '인생내컷', countdown: 5, mirrorPreview: true, mirrorOutput: false,
    showCutLine: true, showBleed: true, hiddenPresets: [], profiles: [], activeProfileId: '',
    ...(readJson(SETTINGS_KEY) || {})
  };
  if (!Array.isArray(s.profiles) || !s.profiles.length) {
    s.profiles = [createProfile({ id: 'dev_default', name: '아이패드 프로 12.9 + CP1500' })];
  }
  if (!Array.isArray(s.hiddenPresets)) s.hiddenPresets = [];
  s.profiles.forEach(cleanProfile);
  if (!s.profiles.some(p => p.id === s.activeProfileId)) s.activeProfileId = s.profiles[0].id;
  return s;
}
function cleanProfile(p) {
  p.paperW = num(p.paperW, 40, 330, 100);
  p.paperH = num(p.paperH, 40, 480, 148);
  p.margin = num(p.margin, 0, 12, 2);
  p.offsetX = num(p.offsetX, -5, 5, 0);
  p.offsetY = num(p.offsetY, -5, 5, 0);
  return p;
}
const saveSettings = s => writeJson(SETTINGS_KEY, s);
const activeProfile = s => s.profiles.find(p => p.id === s.activeProfileId) || s.profiles[0];

function loadFrames() {
  const a = readJson(FRAMES_KEY);
  return Array.isArray(a) ? a.filter(f => f && f.id && f.design) : [];
}
const saveFrames = frames => writeJson(FRAMES_KEY, frames);

// 손님 화면에 나올 프레임: 저장한 것이 먼저, 그다음 프리셋
function guestFrames(settings) {
  return [
    ...loadFrames().filter(f => f.guest !== false).map(f => ({ id: f.id, name: f.name, raw: f.design })),
    ...PRESETS.filter(p => !settings.hiddenPresets.includes(p.id)).map(p => ({ id: p.id, name: p.label, raw: p.design }))
  ];
}

// ==================== 인쇄 / 저장 ====================
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
let printUrl = null;

// 인쇄할 그림을 미리 올려 둔다. 버튼을 누른 순간 바로 인쇄 창을 열기 위해서다.
async function preparePrint(blob, profile) {
  let area = document.getElementById('printArea');
  if (!area) {
    area = document.createElement('div');
    area.id = 'printArea';
    document.body.appendChild(area);
  }
  let style = document.getElementById('printPageStyle');
  if (!style) {
    style = document.createElement('style');
    style.id = 'printPageStyle';
    document.head.appendChild(style);
  }
  const { paperW: w, paperH: h } = profile;
  style.textContent = `@page { size: ${w}mm ${h}mm; margin: 0; }
    #printArea { display: none; }
    @media print {
      html, body { display: block !important; width: ${w}mm !important; height: ${h - 0.3}mm !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #fff !important; }
      body > *:not(#printArea) { display: none !important; }
      #printArea { display: block !important; }
      #printArea img { display: block; width: ${w}mm; height: ${h - 0.3}mm; }
    }`;
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  await img.decode();
  area.replaceChildren(img);
  if (printUrl) URL.revokeObjectURL(printUrl);
  printUrl = url;
}
function clearPrint() {
  const area = document.getElementById('printArea');
  if (area) area.replaceChildren();
  if (printUrl) URL.revokeObjectURL(printUrl);
  printUrl = null;
}

async function shareFile(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  if (!navigator.canShare || !navigator.canShare({ files: [file] })) return false;
  try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') throw e; }
  return true;
}

function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

// 아이패드에서는 공유 창(사진에 저장 등), PC에서는 내려받기
async function saveBlob(blob, filename) {
  if (IS_IOS && await shareFile(blob, filename)) return;
  downloadBlob(blob, filename);
}

// 준비된 그림을 인쇄한다. 'share' 는 아이패드 공유 창의 "프린트"를 쓰는 방식이다.
async function runPrint(blob, profile) {
  if (profile.printMethod === 'share' && await shareFile(blob, '인생내컷.jpg')) return;
  window.print();
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
