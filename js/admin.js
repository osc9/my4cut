/** 관리자 화면: 프레임 편집기와 기기 설정 */
const $ = id => document.getElementById(id);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const settings = loadSettings();
let savedFrames = loadFrames();
const emptyPhoto = () => ({ img: null, name: '', offsetX: 0, offsetY: 0, zoom: 1 });
const state = {
  ...createBaseDesign(),
  currentFrameId: null,
  photos: [0, 1, 2, 3].map(emptyPhoto),
  activePhotoSlot: null,
  selectedStickerId: null,
  filter: 'none',
  activeTab: 'templates'
};
let dirty = false;
let pendingSingleSlot = 0;
let geom = null;
const mainCanvas = $('mainCanvas');
const profile = () => activeProfile(settings);

function showToast(msg, bad) {
  const el = document.createElement('div');
  el.className = 'toast-anim px-4 py-2 rounded-xl bg-studio-slate text-white text-xs font-medium shadow-lg flex items-center gap-2 whitespace-nowrap';
  const dot = document.createElement('span');
  dot.className = `w-1.5 h-1.5 rounded-full ${bad ? 'bg-red-500' : 'bg-emerald-400'}`;
  const text = document.createElement('span');
  text.textContent = msg;
  el.append(dot, text);
  $('toastContainer').replaceChildren(el);
  setTimeout(() => el.remove(), bad ? 5000 : 2600);
}

// ==================== 그리기 ====================
let drawQueued = false;
function requestDraw() {
  if (drawQueued) return;
  drawQueued = true;
  requestAnimationFrame(() => { drawQueued = false; draw(); });
}
function draw() {
  geom = renderSheet(mainCanvas, state, profile(), {
    photos: state.photos, filter: state.filter, placeholder: 'edit',
    cutLine: settings.showCutLine, bleed: settings.showBleed,
    activeSlot: state.activeTab === 'photos' ? state.activePhotoSlot : null,
    selectedSticker: state.selectedStickerId
  });
  const p = profile();
  const mmW = state.layout === 'single' ? p.paperW / 2 : p.paperW;
  $('statusDim').textContent = `${mmW}×${p.paperH}mm · ${geom.W}×${geom.H}px (300DPI)`;
  $('exportDimLabel').textContent = `${geom.W} × ${geom.H} px · ${mmW} × ${p.paperH} mm`;
}

let draftTimer = 0;
function changed() {
  dirty = true;
  requestDraw();
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveDraft, 600);
}
function saveDraft() {
  writeJson(DRAFT_KEY, { design: serializeDesign(state), currentFrameId: state.currentFrameId, dirty });
}
function fontChanged() {
  changed();
  ensureFonts(state).then(requestDraw);
}

// ==================== 디자인 불러오기 / 저장 ====================
function okToReplace() {
  return !dirty || confirm('저장하지 않은 변경이 있습니다. 버리고 계속할까요?');
}
async function applyDesign(raw, frameId) {
  Object.assign(state, await hydrateDesign(raw));
  state.currentFrameId = frameId || null;
  state.selectedStickerId = null;
  dirty = false;
  saveDraft();
  syncUI();
  await ensureFonts(state);
  requestDraw();
}

function saveFrame() {
  const now = Date.now();
  const name = state.frameName.trim() || '이름 없는 프레임';
  const design = { ...serializeDesign(state), frameName: name };
  const next = savedFrames.slice();
  const at = next.findIndex(f => f.id === state.currentFrameId);
  const id = at >= 0 ? state.currentFrameId : 'frame_' + now.toString(36);
  if (at >= 0) next[at] = { ...next[at], name, design, updatedAt: now };
  else next.unshift({ id, name, design, guest: true, updatedAt: now });
  if (!commitFrames(next)) return;
  state.currentFrameId = id;
  dirty = false;
  saveDraft();
  showToast('저장했습니다. 손님 화면에도 나옵니다.');
}
function commitFrames(next) {
  if (!saveFrames(next)) {
    showToast('저장 공간이 부족합니다. 이미지가 든 프레임을 지워 주세요.', true);
    return false;
  }
  savedFrames = next;
  renderSaved();
  return true;
}

const EYE = on => `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>${on ? '' : '<line x1="3" y1="3" x2="21" y2="21"/>'}</svg>`;
const eyeButton = (attr, id, on) => `<button type="button" ${attr}="${esc(id)}" title="${on ? '손님 화면에 보임' : '손님 화면에서 숨김'}" aria-label="손님 화면 표시" aria-pressed="${on}" class="p-1.5 rounded-md ${on ? 'text-studio-accent hover:bg-indigo-50' : 'text-gray-400 hover:bg-gray-100'}">${EYE(on)}</button>`;

let savedRun = 0;
async function renderSaved() {
  const run = ++savedRun;
  const grid = $('savedFramesGrid');
  if (!savedFrames.length) {
    grid.innerHTML = '<p class="col-span-2 py-5 text-center text-[11px] text-studio-muted border border-dashed border-gray-300 rounded-xl">아직 저장한 프레임이 없습니다.<br>프리셋을 고쳐 저장해 보세요.</p>';
    return;
  }
  grid.innerHTML = savedFrames.map(f => `
    <div class="rounded-xl border ${f.id === state.currentFrameId ? 'border-studio-accent' : 'border-studio-border'} bg-white overflow-hidden">
      <button type="button" data-load="${esc(f.id)}" class="w-full block bg-gray-100 p-2" aria-label="${esc(f.name)} 불러오기"><canvas data-thumb="${esc(f.id)}" class="mx-auto h-28 w-auto shadow-sm"></canvas></button>
      <p class="px-2 pt-1.5 text-[11px] font-semibold truncate">${esc(f.name)}</p>
      <div class="flex items-center justify-between px-1 pb-1">
        ${eyeButton('data-eye', f.id, f.guest !== false)}
        <div><button type="button" data-dup="${esc(f.id)}" class="px-1.5 py-1 text-[10px] font-medium text-studio-muted hover:bg-gray-100 rounded-md">복제</button><button type="button" data-del="${esc(f.id)}" class="px-1.5 py-1 text-[10px] font-medium text-red-600 hover:bg-red-50 rounded-md">삭제</button></div>
      </div>
    </div>`).join('');
  for (const f of savedFrames) {
    const st = await hydrateDesign(f.design);
    await ensureFonts(st);
    if (run !== savedRun) return;
    const c = $$('canvas[data-thumb]').find(x => x.dataset.thumb === f.id);
    if (c) renderSheet(c, st, profile(), { placeholder: 'sample', scale: 0.2 });
  }
}

function renderPresets() {
  $('presetsGrid').innerHTML = PRESETS.map(p => {
    const on = !settings.hiddenPresets.includes(p.id);
    return `<div class="rounded-xl border border-studio-border overflow-hidden bg-white">
      <button type="button" data-preset="${p.id}" class="w-full h-14 flex items-center justify-center" style="background:${p.previewBg}" aria-label="${esc(p.label)} 적용">
        <span class="w-9 h-1.5 rounded-full" style="background:${p.previewAccent}"></span>
      </button>
      <div class="flex items-center justify-between pl-2 pr-1 py-0.5">
        <span class="text-[11px] font-semibold truncate">${esc(p.label)}</span>${eyeButton('data-peye', p.id, on)}
      </div></div>`;
  }).join('');
}

$('savedFramesGrid').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { load, eye, dup, del } = b.dataset;
  const f = savedFrames.find(x => x.id === (load || eye || dup || del));
  if (!f) return;
  if (load) {
    if (!okToReplace()) return;
    await applyDesign(f.design, f.id);
    renderSaved();
  } else if (eye) {
    commitFrames(savedFrames.map(x => (x.id === f.id ? { ...x, guest: x.guest === false } : x)));
  } else if (dup) {
    const name = `${f.name} 사본`;
    commitFrames([{ ...f, id: 'frame_' + Date.now().toString(36), name, design: { ...f.design, frameName: name }, updatedAt: Date.now() }, ...savedFrames]);
  } else if (confirm(`"${f.name}" 프레임을 지울까요?`)) {
    if (commitFrames(savedFrames.filter(x => x.id !== f.id)) && state.currentFrameId === f.id) { state.currentFrameId = null; saveDraft(); }
  }
});
$('presetsGrid').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.peye) {
    const id = b.dataset.peye, h = settings.hiddenPresets;
    settings.hiddenPresets = h.includes(id) ? h.filter(x => x !== id) : [...h, id];
    saveSettings(settings);
    renderPresets();
  } else if (okToReplace()) {
    await applyDesign(PRESETS.find(p => p.id === b.dataset.preset).design, null);
    renderSaved();
  }
});
$('btnNewFrame').addEventListener('click', async () => {
  if (!okToReplace()) return;
  await applyDesign({ ...createBaseDesign(), subText: '{날짜}' }, null);
  renderSaved();
});
$('btnSaveFrame').addEventListener('click', saveFrame);

// ---------- 백업 ----------
$('btnBackupSave').addEventListener('click', () => {
  const data = {
    version: 1, app: 'CP1500_4CUT_STUDIO', exportedAt: Date.now(), currentFrameId: state.currentFrameId,
    currentDesign: serializeDesign(state), savedFrames, filter: state.filter
  };
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  saveBlob(new Blob([JSON.stringify(data)], { type: 'application/json' }), `CP1500_4CUT_backup_${stamp}.json`)
    .catch(() => showToast('백업을 저장하지 못했습니다.', true));
});
$('btnBackupLoad').addEventListener('click', () => $('fileBackup').click());
$('fileBackup').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'CP1500_4CUT_STUDIO') throw new Error('format');
    if (!okToReplace()) return;
    const incoming = (Array.isArray(data.savedFrames) ? data.savedFrames : []).filter(Boolean).map((f, i) => {
      const design = f.design || f;
      return { id: String(f.id || `frame_b${Date.now().toString(36)}${i}`), name: String(f.name || design.frameName || '불러온 프레임'), design, guest: f.guest !== false, updatedAt: f.updatedAt || Date.now() };
    });
    const ids = new Set(incoming.map(f => f.id));
    if (incoming.length && !commitFrames([...incoming, ...savedFrames.filter(f => !ids.has(f.id))])) return;
    if (data.currentDesign) {
      const known = savedFrames.some(f => f.id === data.currentFrameId);
      await applyDesign(data.currentDesign, known ? data.currentFrameId : null);
      if (!known) dirty = true;
      renderSaved();
    }
    showToast(data.currentDesign ? '불러왔습니다. 저장을 누르면 손님 화면에 나옵니다.' : '불러왔습니다.');
  } catch (err) {
    showToast('이 앱의 백업 파일이 아니거나 손상된 파일입니다.', true);
  }
});

// ==================== 탭 / 공통 버튼 ====================
function setTab(tab) {
  state.activeTab = tab;
  for (const b of $$('.tab-btn')) {
    const on = b.dataset.tab === tab;
    b.classList.toggle('border-studio-accent', on);
    b.classList.toggle('text-studio-accent', on);
    b.classList.toggle('font-semibold', on);
    b.classList.toggle('border-transparent', !on);
    b.classList.toggle('text-studio-muted', !on);
    $('panel-' + b.dataset.tab).classList.toggle('hidden', !on);
  }
  requestDraw();
}
$$('.tab-btn').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

function segment(sel, on) {
  for (const b of $$(sel)) {
    const a = on(b);
    for (const c of ['bg-white', 'text-studio-ink', 'shadow-2xs', 'font-semibold']) b.classList.toggle(c, a);
    for (const c of ['text-studio-muted', 'font-medium']) b.classList.toggle(c, !a);
  }
}
function chips(sel, on) {
  for (const b of $$(sel)) {
    const a = on(b);
    for (const c of ['border-studio-accent', 'bg-indigo-50', 'text-studio-accent', 'font-semibold']) b.classList.toggle(c, a);
    for (const c of ['border-studio-border', 'text-studio-ink', 'font-medium']) b.classList.toggle(c, !a);
  }
}
// 버튼 묶음 하나를 상태 값 하나에 잇는다
function bindChoice(sel, attr, key, after) {
  $$(sel).forEach(b => b.addEventListener('click', () => {
    state[key] = b.dataset[attr];
    if (after) after();
    syncUI();
    changed();
  }));
}
bindChoice('.layout-btn, .layout-btn-m', 'layout', 'layout');
bindChoice('.bgtype-btn', 'bgtype', 'bgType');
bindChoice('.graddir-btn', 'graddir', 'gradDir');
bindChoice('.pat-btn', 'pat', 'patternStyle');
bindChoice('.deco-btn', 'deco', 'decoStyle');
bindChoice('.tpos-btn', 'tpos', 'textPosition');
bindChoice('.tcolor-chip', 'tcolor', 'textColor');

const COLORS = { inputBgColor: 'bgColor', inputGradStart: 'gradStart', inputGradEnd: 'gradEnd', inputPatBase: 'patternBase', inputPatColor: 'patternColor', inputDecoColor: 'decoColor', inputPhotoBorderColor: 'photoBorderColor', inputTextColor: 'textColor' };
for (const [id, key] of Object.entries(COLORS)) {
  $(id).addEventListener('input', e => { state[key] = e.target.value.toUpperCase(); syncUI(); changed(); });
}
const px = v => `${v} px`;
const SLIDERS = {
  sliderBgOverlay: ['bgOverlayOpacity', 'bgOverlayVal', v => `${Math.round(v * 100)}%`],
  sliderOuterPad: ['outerPadding', 'valOuterPad', px],
  sliderPhotoGap: ['photoGap', 'valPhotoGap', px],
  sliderRadius: ['cornerRadius', 'valRadius', px],
  sliderPhotoBorder: ['photoBorderWidth', 'valPhotoBorder', px],
  sliderTitleSize: ['titleSize', 'valTitleSize', px],
  sliderSubSize: ['subSize', 'valSubSize', px],
  sliderLetterSpacing: ['letterSpacing', 'valLetterSpacing', px],
  sliderLogoSize: ['logoSize', 'valLogoSize', px]
};
for (const [id, [key, label, fmt]] of Object.entries(SLIDERS)) {
  $(id).addEventListener('input', e => { state[key] = +e.target.value; $(label).textContent = fmt(state[key]); changed(); });
}
$('inputFrameName').addEventListener('input', e => { state.frameName = e.target.value; changed(); });
$('inputTitleText').addEventListener('input', e => { state.titleText = e.target.value; fontChanged(); });
$('inputSubText').addEventListener('input', e => { state.subText = e.target.value; fontChanged(); });
$('selectFont').addEventListener('change', e => { state.fontFamily = e.target.value; fontChanged(); });
$('toggleTextShadow').addEventListener('change', e => { state.textShadow = e.target.checked; changed(); });

for (const [ids, key] of [[['btnToggleBleed', 'btnToggleBleedM'], 'showBleed'], [['btnToggleCutLine', 'btnToggleCutLineM'], 'showCutLine']]) {
  ids.forEach(id => $(id).addEventListener('click', () => {
    settings[key] = !settings[key];
    saveSettings(settings);
    syncToggles();
    requestDraw();
  }));
}
function syncToggles() {
  for (const [id, on, label] of [['btnToggleBleed', settings.showBleed, '안전선'], ['btnToggleCutLine', settings.showCutLine, '재단선']]) {
    for (const b of [$(id), $(id + 'M')]) { b.style.opacity = on ? 1 : 0.45; b.setAttribute('aria-pressed', on); }
    $(id + 'M').textContent = `${label} ${on ? 'ON' : 'OFF'}`;
  }
}

// ==================== 화면 값 맞추기 ====================
$('solidSwatchList').innerHTML = SOLID_SWATCHES.map(c => `<button type="button" data-swatch="${c}" title="${c}" class="w-7 h-7 rounded-full border border-gray-300" style="background:${c}"></button>`).join('');
$('solidSwatchList').addEventListener('click', e => {
  const c = e.target.dataset.swatch;
  if (c) { state.bgColor = c; syncUI(); changed(); }
});
$('filterChipsGrid').innerHTML = FILTERS.map(f => `<button type="button" data-filter="${f.id}" class="filter-btn py-1.5 text-[11px] rounded-lg border">${f.name}</button>`).join('');
bindChoice('.filter-btn', 'filter', 'filter');

function syncUI() {
  segment('.layout-btn, .layout-btn-m', b => b.dataset.layout === state.layout);
  segment('.bgtype-btn', b => b.dataset.bgtype === state.bgType);
  segment('.tpos-btn', b => b.dataset.tpos === state.textPosition);
  chips('.graddir-btn', b => b.dataset.graddir === state.gradDir);
  chips('.pat-btn', b => b.dataset.pat === state.patternStyle);
  chips('.deco-btn', b => b.dataset.deco === state.decoStyle);
  chips('.filter-btn', b => b.dataset.filter === state.filter);
  for (const [t, id] of [['solid', 'bgOptSolid'], ['gradient', 'bgOptGradient'], ['pattern', 'bgOptPattern'], ['image', 'bgOptImage']]) $(id).classList.toggle('hidden', state.bgType !== t);
  for (const [id, key] of Object.entries(COLORS)) $(id).value = state[key];
  $('solidColorHex').textContent = state.bgColor;
  $('gradStartHex').textContent = state.gradStart;
  $('gradEndHex').textContent = state.gradEnd;
  for (const [id, [key, label, fmt]] of Object.entries(SLIDERS)) { $(id).value = state[key]; $(label).textContent = fmt(state[key]); }
  $('inputFrameName').value = state.frameName;
  $('inputTitleText').value = state.titleText;
  $('inputSubText').value = state.subText;
  $('selectFont').value = state.fontFamily;
  $('toggleTextShadow').checked = state.textShadow;
  $('bgImgStatus').textContent = state.bgImage ? '배경 이미지 등록됨' : '등록된 배경 이미지 없음';
  $('btnRemoveBgImg').classList.toggle('hidden', !state.bgImage);
  $('logoStatus').textContent = state.logoImage ? '로고 등록됨' : '등록된 로고 없음';
  $('btnRemoveLogo').classList.toggle('hidden', !state.logoImage);
  $('logoSizeRow').classList.toggle('hidden', !state.logoImage);
  syncSticker();
  syncPhotos();
  syncToggles();
}

// ==================== 이미지 파일 ====================
// 큰 사진은 줄여서 메모리와 저장 공간을 아낀다
async function readImage(file, max) {
  if (!file || !file.type.startsWith('image/')) throw new Error('이미지 파일만 선택할 수 있습니다.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error('이미지를 불러오지 못했습니다.'); });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}
function onFile(inputId, handler) {
  $(inputId).addEventListener('change', async e => {
    const files = Array.from(e.target.files);
    e.target.value = '';
    if (!files.length) return;
    try { await handler(files); } catch (err) { showToast(err.message, true); }
  });
}
const storable = async (file, max, type) => {
  const dataUrl = (await readImage(file, max)).toDataURL(type, 0.88);
  return { img: await loadImageFromSrc(dataUrl), dataUrl };
};

async function setPhoto(slot, file) {
  state.photos[slot] = { ...emptyPhoto(), img: await readImage(file, 1800), name: file.name };
  state.activePhotoSlot = slot;
}
async function addPhotos(files) {
  const empty = state.photos.map((p, i) => (p.img ? -1 : i)).filter(i => i >= 0);
  const targets = files.length >= 4 || !empty.length ? [0, 1, 2, 3] : empty;
  for (let i = 0; i < Math.min(files.length, targets.length); i++) await setPhoto(targets[i], files[i]);
  syncPhotos();
  requestDraw();
}
onFile('fileBulkPhotos', addPhotos);
onFile('fileSinglePhoto', async ([f]) => { await setPhoto(pendingSingleSlot, f); syncPhotos(); requestDraw(); });
onFile('fileBgImage', async ([f]) => { state.bgImage = await storable(f, 1748, 'image/jpeg'); syncUI(); changed(); });
onFile('fileLogoImage', async ([f]) => { state.logoImage = await storable(f, 600, 'image/png'); syncUI(); changed(); });
onFile('fileStickerImage', async ([f]) => { const s = await storable(f, 400, 'image/png'); addSticker('image', s.dataUrl, 120); });
$('btnUploadBgImg').addEventListener('click', () => $('fileBgImage').click());
$('btnRemoveBgImg').addEventListener('click', () => { state.bgImage = null; syncUI(); changed(); });
$('btnUploadLogo').addEventListener('click', () => $('fileLogoImage').click());
$('btnRemoveLogo').addEventListener('click', () => { state.logoImage = null; syncUI(); changed(); });
$('btnUploadSticker').addEventListener('click', () => $('fileStickerImage').click());
$('photoDropZone').addEventListener('click', () => $('fileBulkPhotos').click());

for (const [el, mark] of [[$('photoDropZone'), $('photoDropZone')], [$('canvasStage'), $('canvasWrapper')]]) {
  el.addEventListener('dragover', e => { e.preventDefault(); mark.classList.add('drop-active'); });
  el.addEventListener('dragleave', () => mark.classList.remove('drop-active'));
  el.addEventListener('drop', e => {
    e.preventDefault();
    mark.classList.remove('drop-active');
    const files = Array.from(e.dataTransfer.files);
    if (files.length) addPhotos(files).catch(err => showToast(err.message, true));
  });
}

// ==================== 사진 탭 ====================
function openSlot(i) { pendingSingleSlot = i; $('fileSinglePhoto').click(); }
function syncPhotos() {
  $('photoCountLabel').textContent = `${state.photos.filter(p => p.img).length} / 4`;
  $('photoSlotsList').innerHTML = state.photos.map((p, i) => `
    <div class="flex items-center gap-2.5 p-2 rounded-xl border ${state.activePhotoSlot === i && p.img ? 'border-studio-accent bg-indigo-50/40' : 'border-studio-border'}">
      <button type="button" data-pick="${i}" class="flex items-center gap-2.5 flex-1 min-w-0 text-left">
        <span class="w-11 h-9 rounded-md bg-gray-100 overflow-hidden flex items-center justify-center text-xs font-mono text-studio-muted shrink-0">${p.img ? `<canvas data-mini="${i}" width="88" height="72" class="w-full h-full"></canvas>` : i + 1}</span>
        <span class="text-xs truncate ${p.img ? 'font-medium' : 'text-studio-muted'}">${p.img ? esc(p.name) : `${i + 1}번 사진 선택`}</span>
      </button>
      ${p.img ? `<button type="button" data-change="${i}" class="px-2 py-1 text-[11px] font-medium text-studio-accent hover:bg-indigo-50 rounded-md">교체</button><button type="button" data-clear="${i}" class="px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 rounded-md">제거</button>` : ''}
    </div>`).join('');
  $$('canvas[data-mini]').forEach(c => {
    const img = state.photos[c.dataset.mini].img;
    const k = Math.max(88 / img.width, 72 / img.height);
    c.getContext('2d').drawImage(img, (88 - img.width * k) / 2, (72 - img.height * k) / 2, img.width * k, img.height * k);
  });
  const a = state.photos[state.activePhotoSlot];
  $('activePhotoControls').classList.toggle('hidden', !(a && a.img));
  if (a && a.img) {
    $('activePhotoTitle').textContent = `${state.activePhotoSlot + 1}번 사진 조정`;
    $('sliderPhotoZoom').value = a.zoom;
    $('photoZoomVal').textContent = `${a.zoom.toFixed(2)}×`;
  }
}
$('photoSlotsList').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.clear) { state.photos[b.dataset.clear] = emptyPhoto(); syncPhotos(); requestDraw(); return; }
  const i = +(b.dataset.pick || b.dataset.change);
  if (b.dataset.change || !state.photos[i].img) openSlot(i);
  else { state.activePhotoSlot = i; syncPhotos(); requestDraw(); }
});
function setZoom(i, z) {
  state.photos[i].zoom = Math.max(1, Math.min(3, z));
  if (i === state.activePhotoSlot) {
    $('sliderPhotoZoom').value = state.photos[i].zoom;
    $('photoZoomVal').textContent = `${state.photos[i].zoom.toFixed(2)}×`;
  }
  requestDraw();
}
$('sliderPhotoZoom').addEventListener('input', e => setZoom(state.activePhotoSlot, +e.target.value));
$('btnResetPhotoPos').addEventListener('click', () => {
  Object.assign(state.photos[state.activePhotoSlot], { offsetX: 0, offsetY: 0, zoom: 1 });
  syncPhotos();
  requestDraw();
});

// ==================== 스티커 ====================
$('emojiStickerGrid').innerHTML = EMOJI_STICKERS.map(e => `<button type="button" data-emoji="${e}" class="aspect-square text-xl rounded-lg bg-gray-50 hover:bg-indigo-50 border border-studio-border">${e}</button>`).join('');
$('emojiStickerGrid').addEventListener('click', e => { if (e.target.dataset.emoji) addSticker('emoji', e.target.dataset.emoji, 64); });
const newStickerId = () => 'stk_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function addSticker(type, content, size) {
  const s = { id: newStickerId(), type, content, x: 0.5, y: 0.5, size, rotation: 0 };
  state.stickers.push(s);
  state.selectedStickerId = s.id;
  syncSticker();
  changed();
}
const selectedSticker = () => state.stickers.find(s => s.id === state.selectedStickerId);
function syncSticker() {
  const s = selectedSticker();
  $('selectedStickerBar').classList.toggle('hidden', !s);
  if (!s) return;
  $('sliderStickerSize').value = s.size;
  $('valStickerSize').textContent = px(s.size);
  $('sliderStickerRot').value = s.rotation || 0;
  $('valStickerRot').textContent = `${s.rotation || 0}°`;
}
$('sliderStickerSize').addEventListener('input', e => { selectedSticker().size = +e.target.value; syncSticker(); changed(); });
$('sliderStickerRot').addEventListener('input', e => { selectedSticker().rotation = +e.target.value; syncSticker(); changed(); });
$('btnStickerDup').addEventListener('click', () => {
  const s = selectedSticker();
  const c = { ...s, id: newStickerId(), x: Math.min(0.95, s.x + 0.06), y: Math.min(0.97, s.y + 0.03) };
  state.stickers.push(c);
  state.selectedStickerId = c.id;
  syncSticker();
  changed();
});
function deleteSticker() {
  state.stickers = state.stickers.filter(s => s.id !== state.selectedStickerId);
  state.selectedStickerId = null;
  syncSticker();
  changed();
}
$('btnStickerDel').addEventListener('click', deleteSticker);
document.addEventListener('keydown', e => {
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedSticker() && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
    e.preventDefault();
    deleteSticker();
  }
});

// ==================== 캔버스에서 직접 움직이기 ====================
let drag = null;
let lastDrag = null;
function hit(e) {
  const r = mainCanvas.getBoundingClientRect();
  const X = (e.clientX - r.left) * geom.W / r.width;
  const Y = (e.clientY - r.top) * geom.H / r.height;
  // 용지 좌표를 네컷 한 줄 안의 좌표로 바꾼다
  const u = geom.units.find(q => X >= q.x && X < q.x + geom.uw) || geom.units[0];
  const x = (X - u.x - geom.m) / geom.s, y = (Y - u.y - geom.m) / geom.s;
  let sticker = null;
  for (const s of state.stickers) {
    const a = -(s.rotation || 0) * Math.PI / 180;
    const dx = x - s.x * geom.vw, dy = y - s.y * geom.vh;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    const img = s.type === 'image' && imageCache.get(s.content);
    const hh = img ? s.size * img.height / img.width : s.size;
    if (Math.abs(lx) <= s.size / 2 + 8 && Math.abs(ly) <= hh / 2 + 8) sticker = s;
  }
  const slot = geom.metrics.slots.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
  return { x, y, sticker, slot };
}
mainCanvas.addEventListener('pointerdown', e => {
  drag = lastDrag = null;
  const h = hit(e);
  state.selectedStickerId = h.sticker ? h.sticker.id : null;
  if (h.sticker) {
    drag = { sticker: h.sticker, x: h.x, y: h.y, ox: h.sticker.x, oy: h.sticker.y };
    setTab('text');
  } else if (h.slot) {
    const p = state.photos[h.slot.index];
    drag = { slot: h.slot, photo: p, x: h.x, y: h.y };
    if (p.img) {
      const f = photoFit(p, h.slot);
      drag.ox = f.ox; drag.oy = f.oy;
      state.activePhotoSlot = h.slot.index;
      setTab('photos');
      syncPhotos();
    }
  }
  if (drag) {
    drag.cx = e.clientX;
    drag.cy = e.clientY;
    mainCanvas.setPointerCapture(e.pointerId);
  }
  syncSticker();
  requestDraw();
});
mainCanvas.addEventListener('pointermove', e => {
  if (!drag) return;
  const r = mainCanvas.getBoundingClientRect();
  const k = geom.W / r.width / geom.s;
  const dx = (e.clientX - drag.cx) * k, dy = (e.clientY - drag.cy) * k;
  if (Math.hypot(dx, dy) > 6) drag.moved = true;
  if (!drag.moved) return;
  if (drag.sticker) {
    drag.sticker.x = Math.max(0, Math.min(1, drag.ox + dx / geom.vw));
    drag.sticker.y = Math.max(0, Math.min(1, drag.oy + dy / geom.vh));
    changed();
  } else if (drag.photo.img) {
    drag.photo.offsetX = drag.ox + dx;
    drag.photo.offsetY = drag.oy + dy;
    const f = photoFit(drag.photo, drag.slot);
    drag.photo.offsetX = f.ox;
    drag.photo.offsetY = f.oy;
    requestDraw();
  }
});
mainCanvas.addEventListener('pointerup', () => { lastDrag = drag; drag = null; });
mainCanvas.addEventListener('pointercancel', () => { drag = null; });
// 파일 창은 click 에서 열어야 아이패드 사파리가 막지 않는다
mainCanvas.addEventListener('click', () => {
  const d = lastDrag;
  lastDrag = null;
  if (d && d.slot && !d.moved && !d.photo.img) { setTab('photos'); openSlot(d.slot.index); }
});
mainCanvas.addEventListener('wheel', e => {
  const h = hit(e);
  if (!h.slot || !state.photos[h.slot.index].img) return;
  e.preventDefault();
  state.activePhotoSlot = h.slot.index;
  setZoom(h.slot.index, state.photos[h.slot.index].zoom - Math.sign(e.deltaY) * 0.06);
  syncPhotos();
}, { passive: false });

// ==================== 내보내기 ====================
$('btnExportToggle').addEventListener('click', e => { e.stopPropagation(); $('exportMenu').classList.toggle('hidden'); });
document.addEventListener('click', e => { if (!$('exportDropdownWrap').contains(e.target)) $('exportMenu').classList.add('hidden'); });
async function exportAs(kind) {
  $('exportMenu').classList.add('hidden');
  try {
    if (kind !== 'frame' && state.photos.some(p => !p.img) && !confirm('사진이 빈 칸이 있습니다. 그대로 내보낼까요?')) return;
    await ensureFonts(state);
    const c = document.createElement('canvas');
    renderSheet(c, state, profile(), { photos: state.photos, filter: state.filter, placeholder: 'sample', cutLine: settings.showCutLine && kind !== 'frame', transparent: kind === 'frame' });
    const jpg = kind === 'jpg';
    const blob = await canvasToBlob(c, jpg ? 'image/jpeg' : 'image/png', 0.95);
    await saveBlob(blob, `${sanitizeFilename(state.frameName)}${kind === 'frame' ? '_투명틀' : ''}.${jpg ? 'jpg' : 'png'}`);
    showToast('내보냈습니다.');
  } catch (err) {
    showToast('내보내지 못했습니다. 다시 시도해 주세요.', true);
  }
}
$('btnExportPng').addEventListener('click', () => exportAs('png'));
$('btnExportJpg').addEventListener('click', () => exportAs('jpg'));
$('btnExportTransparent').addEventListener('click', () => exportAs('frame'));

// ==================== 기기 설정 ====================
function commitSettings() {
  if (!saveSettings(settings)) showToast('기기 설정을 저장하지 못했습니다.', true);
  requestDraw();
}
function syncDevice() {
  const p = profile();
  $('selectProfile').innerHTML = settings.profiles.map(q => `<option value="${esc(q.id)}">${esc(q.name)}</option>`).join('');
  $('selectProfile').value = p.id;
  $('btnDelProfile').disabled = settings.profiles.length < 2;
  $('inputProfileName').value = p.name;
  $('inputPaperW').value = p.paperW;
  $('inputPaperH').value = p.paperH;
  chips('.paper-btn', b => +b.dataset.w === p.paperW && +b.dataset.h === p.paperH);
  for (const [id, key] of Object.entries(DEVICE_SLIDERS)) { $(id).value = p[key]; $('val_' + key).textContent = `${p[key]} mm`; }
  chips('.pm-btn', b => b.dataset.pm === p.printMethod);
  $('inputBoothTitle').value = settings.boothTitle;
  chips('.cd-btn', b => +b.dataset.cd === settings.countdown);
  $('toggleMirrorPreview').checked = settings.mirrorPreview;
  $('toggleMirrorOutput').checked = settings.mirrorOutput;
}
const DEVICE_SLIDERS = { sliderMargin: 'margin', sliderOffX: 'offsetX', sliderOffY: 'offsetY' };
$('paperPresetGrid').innerHTML = PAPER_PRESETS.map(q => `<button type="button" data-w="${q.w}" data-h="${q.h}" class="paper-btn py-1.5 text-[11px] rounded-lg border">${q.name}</button>`).join('');
$('paperPresetGrid').addEventListener('click', e => {
  if (!e.target.dataset.w) return;
  Object.assign(profile(), { paperW: +e.target.dataset.w, paperH: +e.target.dataset.h });
  syncDevice(); commitSettings(); renderSaved();
});
$('selectProfile').addEventListener('change', e => { settings.activeProfileId = e.target.value; syncDevice(); commitSettings(); renderSaved(); });
$('btnAddProfile').addEventListener('click', () => {
  const p = createProfile({ ...profile(), id: createProfile().id, name: `새 기기 ${settings.profiles.length + 1}` });
  settings.profiles.push(p);
  settings.activeProfileId = p.id;
  syncDevice(); commitSettings();
  $('inputProfileName').select();
});
$('btnDelProfile').addEventListener('click', () => {
  if (settings.profiles.length < 2 || !confirm(`"${profile().name}" 기기 설정을 지울까요?`)) return;
  settings.profiles = settings.profiles.filter(q => q.id !== settings.activeProfileId);
  settings.activeProfileId = settings.profiles[0].id;
  syncDevice(); commitSettings(); renderSaved();
});
$('inputProfileName').addEventListener('change', e => { profile().name = e.target.value.trim() || '이름 없는 기기'; syncDevice(); commitSettings(); });
for (const [id, key] of [['inputPaperW', 'paperW'], ['inputPaperH', 'paperH']]) {
  $(id).addEventListener('change', e => {
    const p = profile();
    p[key] = num(e.target.value, 40, key === 'paperW' ? 330 : 480, p[key]);
    syncDevice(); commitSettings(); renderSaved();
  });
}
for (const [id, key] of Object.entries(DEVICE_SLIDERS)) {
  $(id).addEventListener('input', e => { profile()[key] = +e.target.value; $('val_' + key).textContent = `${e.target.value} mm`; commitSettings(); });
}
$$('.pm-btn').forEach(b => b.addEventListener('click', () => { profile().printMethod = b.dataset.pm; syncDevice(); commitSettings(); }));
$$('.cd-btn').forEach(b => b.addEventListener('click', () => { settings.countdown = +b.dataset.cd; syncDevice(); commitSettings(); }));
$('inputBoothTitle').addEventListener('input', e => { settings.boothTitle = e.target.value; commitSettings(); });
$('toggleMirrorPreview').addEventListener('change', e => { settings.mirrorPreview = e.target.checked; commitSettings(); });
$('toggleMirrorOutput').addEventListener('change', e => { settings.mirrorOutput = e.target.checked; commitSettings(); });

// 시험지에서 안 보인 선 수로 여백과 위치를 계산한다. 1mm 는 여유분이다.
$('btnAutoFit').addEventListener('click', () => {
  const [l, r, t, b] = ['cutL', 'cutR', 'cutT', 'cutB'].map(id => num($(id).value, 0, 8, 0));
  const p = profile();
  p.offsetX = (l - r) / 2;
  p.offsetY = (t - b) / 2;
  p.margin = Math.max((l + r) / 2, (t + b) / 2) + 1;
  syncDevice(); commitSettings(); renderSaved();
  showToast(`여백 ${p.margin}mm, 위치 ${p.offsetX} / ${p.offsetY}mm로 맞췄습니다.`);
});
async function printCanvas(render) {
  try {
    const c = document.createElement('canvas');
    render(c);
    const blob = await canvasToBlob(c, 'image/jpeg', 0.95);
    await preparePrint(blob, profile());
    await runPrint(blob, profile());
  } catch (err) {
    showToast('인쇄 창을 열지 못했습니다. 다시 눌러 주세요.', true);
  }
}
$('btnTestPage').addEventListener('click', () => printCanvas(c => renderTestPage(c, profile())));
$('btnPrintFrame').addEventListener('click', () => printCanvas(c => renderSheet(c, state, profile(), {
  photos: state.photos, filter: state.filter, placeholder: 'sample', cutLine: settings.showCutLine, full: true
})));

// ==================== 시작 ====================
(async () => {
  renderPresets();
  syncDevice();
  const draft = readJson(DRAFT_KEY);
  if (draft && draft.design) {
    const known = savedFrames.some(f => f.id === draft.currentFrameId);
    await applyDesign(draft.design, known ? draft.currentFrameId : null);
    dirty = !!draft.dirty;
  } else {
    await applyDesign(PRESETS[0].design, null);
  }
  renderSaved();
})();
