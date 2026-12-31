/**
 * CP1500 4CUT STUDIO - 그리기 엔진 (편집기와 손님 화면이 함께 쓴다)
 */
const BLEED_PX = 35; // 3mm @ 300DPI ≈ 35.43px

const LAYOUTS = {
  double:  { canvasW: 1181, canvasH: 1748, unitW: 590.5, unitH: 1748, label: '1×4 더블', mm: '100×148mm' },
  grid2x2: { canvasW: 1181, canvasH: 1748, unitW: 1181,  unitH: 1748, label: '2×2 엽서', mm: '100×148mm' },
  single:  { canvasW: 590,  canvasH: 1748, unitW: 590,   unitH: 1748, label: '1×4 싱글', mm: '50×148mm' }
};

const SOLID_SWATCHES = [
  '#FFFFFF', '#FFF8F0', '#FAF9F6', '#F3F4F6', '#18181B',
  '#0F172A', '#FFE4E6', '#E0F2FE', '#DCFCE7', '#FEF3C7'
];

const FILTERS = [
  { id: 'none',   name: '원본', css: 'none' },
  { id: 'bright', name: '밝게', css: 'brightness(1.1) contrast(0.96) saturate(1.05)' },
  { id: 'film',   name: '필름', css: 'sepia(0.18) contrast(1.07) brightness(1.02) saturate(0.92)' },
  { id: 'bw',     name: '흑백', css: 'grayscale(100%) contrast(1.08)' },
  { id: 'warm',   name: '웜톤', css: 'sepia(0.12) saturate(1.12) brightness(1.03)' },
  { id: 'cool',   name: '쿨톤', css: 'saturate(0.88) contrast(1.04) brightness(1.02) hue-rotate(-7deg)' }
];

const EMOJI_STICKERS = ['🎂', '🎉', '🎈', '🕯️', '✨', '🥂', '🎀', '🤍', '🖤', '🌸', '⭐', '💍', '🍰', '💌'];

// ==================== 8종 테마 프리셋 ====================
const PRESETS = [
  {
    id: 'birthday_party',
    label: 'Birthday Party',
    previewBg: 'linear-gradient(135deg, #FFF8F0 0%, #FDEBD0 100%)',
    previewAccent: '#D4AF37',
    design: {
      frameName: 'Birthday Party',
      layout: 'double',
      bgType: 'pattern',
      bgColor: '#FFF8F0',
      gradStart: '#FFF8F0',
      gradEnd: '#FDE8D7',
      gradDir: 'vertical',
      patternBase: '#FFF8F0',
      patternColor: '#E5B869',
      patternStyle: 'confetti',
      decoStyle: 'thin',
      decoColor: '#D4AF37',
      outerPadding: 44,
      photoGap: 20,
      cornerRadius: 8,
      photoBorderWidth: 0,
      photoBorderColor: '#FFFFFF',
      textPosition: 'split',
      titleText: 'Birthday Party',
      subText: 'HAPPY BIRTHDAY · {날짜}',
      fontFamily: 'Great Vibes',
      textColor: '#5C3D2E',
      titleSize: 56,
      subSize: 19,
      letterSpacing: 1,
      textShadow: false,
      stickers: [
        { id: 'stk_1', type: 'emoji', content: '✨', x: 0.14, y: 0.045, size: 38, rotation: -12 },
        { id: 'stk_2', type: 'emoji', content: '🎀', x: 0.87, y: 0.048, size: 42, rotation: 14 },
        { id: 'stk_3', type: 'emoji', content: '🎂', x: 0.14, y: 0.945, size: 42, rotation: -8 },
        { id: 'stk_4', type: 'emoji', content: '✨', x: 0.87, y: 0.942, size: 34, rotation: 10 }
      ]
    }
  },
  {
    id: 'minimal_ivory',
    label: 'Minimal Ivory',
    previewBg: '#FAF9F6',
    previewAccent: '#222222',
    design: {
      frameName: 'OUR MOMENTS',
      layout: 'double',
      bgType: 'solid',
      bgColor: '#FAF9F6',
      decoStyle: 'none',
      decoColor: '#D4D4D8',
      outerPadding: 40,
      photoGap: 20,
      cornerRadius: 0,
      photoBorderWidth: 0,
      photoBorderColor: '#FFFFFF',
      textPosition: 'bottom',
      titleText: 'OUR MOMENTS',
      subText: '{날짜}',
      fontFamily: 'Playfair Display',
      textColor: '#222222',
      titleSize: 40,
      subSize: 18,
      letterSpacing: 3,
      textShadow: false,
      stickers: []
    }
  },
  {
    id: 'classic_black',
    label: 'Classic Black',
    previewBg: '#18181B',
    previewAccent: '#FFFFFF',
    design: {
      frameName: 'FOUR CUT',
      layout: 'double',
      bgType: 'solid',
      bgColor: '#18181B',
      decoStyle: 'none',
      decoColor: '#52525B',
      outerPadding: 38,
      photoGap: 18,
      cornerRadius: 0,
      photoBorderWidth: 0,
      photoBorderColor: '#FFFFFF',
      textPosition: 'bottom',
      titleText: 'FOUR CUT',
      subText: 'MEMORY ARCHIVE',
      fontFamily: 'Montserrat',
      textColor: '#FFFFFF',
      titleSize: 38,
      subSize: 17,
      letterSpacing: 4.5,
      textShadow: false,
      stickers: []
    }
  },
  {
    id: 'retro_film',
    label: 'Retro Film',
    previewBg: '#1F1F23',
    previewAccent: '#F59E0B',
    design: {
      frameName: 'KODAK 400',
      layout: 'double',
      bgType: 'solid',
      bgColor: '#1F1F23',
      decoStyle: 'film',
      decoColor: '#F5F5F4',
      outerPadding: 54,
      photoGap: 22,
      cornerRadius: 4,
      photoBorderWidth: 0,
      photoBorderColor: '#FFFFFF',
      textPosition: 'bottom',
      titleText: 'KODAK 400',
      subText: '{날짜}',
      fontFamily: 'JetBrains Mono',
      textColor: '#F59E0B',
      titleSize: 34,
      subSize: 19,
      letterSpacing: 3,
      textShadow: false,
      stickers: []
    }
  },
  {
    id: 'midnight_party',
    label: 'Midnight Party',
    previewBg: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
    previewAccent: '#FDE68A',
    design: {
      frameName: 'Birthday Party',
      layout: 'double',
      bgType: 'gradient',
      gradStart: '#0F172A',
      gradEnd: '#1E293B',
      gradDir: 'vertical',
      decoStyle: 'sparkles',
      decoColor: '#FDE68A',
      outerPadding: 44,
      photoGap: 20,
      cornerRadius: 6,
      photoBorderWidth: 2,
      photoBorderColor: '#FDE68A',
      textPosition: 'split',
      titleText: 'Birthday Party',
      subText: 'MAKE A WISH ✨',
      fontFamily: 'Dancing Script',
      textColor: '#FDE68A',
      titleSize: 52,
      subSize: 20,
      letterSpacing: 1.5,
      textShadow: true,
      stickers: [
        { id: 'stk_m1', type: 'emoji', content: '🥂', x: 0.86, y: 0.94, size: 42, rotation: 10 }
      ]
    }
  },
  {
    id: 'pastel_gingham',
    label: 'Pastel Gingham',
    previewBg: 'repeating-linear-gradient(45deg, #E0F2FE 0 8px, #BAE6FD 8px 16px)',
    previewAccent: '#0369A1',
    design: {
      frameName: '오늘의 기록',
      layout: 'double',
      bgType: 'pattern',
      patternBase: '#E0F2FE',
      patternColor: '#BAE6FD',
      patternStyle: 'check',
      decoStyle: 'none',
      decoColor: '#FFFFFF',
      outerPadding: 42,
      photoGap: 22,
      cornerRadius: 12,
      photoBorderWidth: 6,
      photoBorderColor: '#FFFFFF',
      textPosition: 'bottom',
      titleText: '오늘의 기록',
      subText: '{날짜}',
      fontFamily: 'Gowun Dodum',
      textColor: '#0C4A6E',
      titleSize: 42,
      subSize: 20,
      letterSpacing: 1,
      textShadow: false,
      stickers: [
        { id: 'stk_g1', type: 'emoji', content: '🤍', x: 0.84, y: 0.935, size: 34, rotation: 8 }
      ]
    }
  },
  {
    id: 'peach_blush',
    label: 'Peach Blush',
    previewBg: 'linear-gradient(135deg, #FFE4E6 0%, #FFF1F2 100%)',
    previewAccent: '#881337',
    design: {
      frameName: 'SWEET DAY',
      layout: 'double',
      bgType: 'gradient',
      gradStart: '#FFE4E6',
      gradEnd: '#FFF1F2',
      gradDir: 'vertical',
      decoStyle: 'double',
      decoColor: '#FDA4AF',
      outerPadding: 48,
      photoGap: 20,
      cornerRadius: 6,
      photoBorderWidth: 0,
      photoBorderColor: '#FFFFFF',
      textPosition: 'bottom',
      titleText: 'SWEET DAY',
      subText: 'SPECIAL MEMORIES',
      fontFamily: 'Playfair Display',
      textColor: '#881337',
      titleSize: 40,
      subSize: 17,
      letterSpacing: 3,
      textShadow: false,
      stickers: []
    }
  },
  {
    id: 'editorial_grid',
    label: 'Editorial Grid',
    previewBg: '#FFFFFF',
    previewAccent: '#111827',
    design: {
      frameName: 'DAILY LOG',
      layout: 'double',
      bgType: 'pattern',
      patternBase: '#FFFFFF',
      patternColor: '#E5E7EB',
      patternStyle: 'grid',
      decoStyle: 'corners',
      decoColor: '#111827',
      outerPadding: 42,
      photoGap: 20,
      cornerRadius: 0,
      photoBorderWidth: 3,
      photoBorderColor: '#111827',
      textPosition: 'top',
      titleText: 'DAILY LOG',
      subText: 'NO. 01 · 2026',
      fontFamily: 'Montserrat',
      textColor: '#111827',
      titleSize: 38,
      subSize: 17,
      letterSpacing: 4,
      textShadow: false,
      stickers: []
    }
  }
];

// ==================== 상태 관리 ====================
function createBaseDesign() {
  return {
    frameName: '새 프레임',
    layout: 'double',
    bgType: 'solid',
    bgColor: '#FFFFFF',
    gradStart: '#FFE4E6',
    gradEnd: '#FFF1F2',
    gradDir: 'vertical',
    patternBase: '#FFFFFF',
    patternColor: '#E5E7EB',
    patternStyle: 'dot',
    bgImage: null,       // { img, dataUrl } (runtime)
    bgOverlayOpacity: 0,
    decoStyle: 'none',
    decoColor: '#D4AF37',
    outerPadding: 40,
    photoGap: 20,
    cornerRadius: 0,
    photoBorderWidth: 0,
    photoBorderColor: '#FFFFFF',
    textPosition: 'bottom',
    titleText: 'MY 4CUT',
    subText: '{날짜}',
    fontFamily: 'Noto Sans KR',
    textColor: '#1F2937',
    titleSize: 40,
    subSize: 19,
    letterSpacing: 1,
    textShadow: false,
    logoImage: null,     // { img, dataUrl } (runtime)
    logoSize: 72,
    stickers: []         // [{ id, type:'emoji'|'image', content, img?, x(0..1), y(0..1), size, rotation }]
  };
}

// 런타임 이미지 캐시 (PNG 스티커 등)
const imageCache = new Map();

function loadImageFromSrc(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) return Promise.resolve(imageCache.get(src));
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// 결정론적 난수 생성기 (컨페티/스파클 깜빡임 방지)
function mulberry32(seed) {
  let a = seed;
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function isDarkHex(hex) {
  if (!hex || hex.length < 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.48;
}

function sanitizeFilename(name) {
  return (name || 'CP1500_4cut')
    .replace(/['"`]/g, '')
    .replace(/[^a-zA-Z0-9가-힣_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'CP1500_4cut';
}

// 크로스 브라우저 자간 지원 텍스트 렌더링
function drawTextWithSpacing(ctx, text, cx, cy, spacing, maxWidth) {
  if (!text) return;
  ctx.save();
  if (!spacing || spacing === 0) {
    ctx.fillText(text, cx, cy, maxWidth);
    ctx.restore();
    return;
  }
  const chars = Array.from(text);
  const widths = chars.map(ch => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);

  let scaleX = 1;
  if (maxWidth && totalW > maxWidth) {
    scaleX = maxWidth / totalW;
  }
  ctx.translate(cx, cy);
  ctx.scale(scaleX, 1);
  ctx.textAlign = 'left';
  let curX = -totalW / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], curX, 0);
    curX += widths[i] + spacing;
  }
  ctx.restore();
}

// ==================== 단위(Unit) 좌표 계산 ====================
function getUnitMetrics(unitW, unitH, st) {
  const pad = st.outerPadding;
  const gap = st.photoGap;
  const isGrid = st.layout === 'grid2x2';
  const slots = [];

  let topTextH = 0;
  let bottomTextH = 0;
  if (st.textPosition === 'bottom') {
    bottomTextH = isGrid ? 250 : 210;
  } else if (st.textPosition === 'top') {
    topTextH = isGrid ? 250 : 210;
  } else if (st.textPosition === 'split') {
    topTextH = isGrid ? 165 : 145;
    bottomTextH = isGrid ? 155 : 135;
  }

  const startY = topTextH > 0 ? topTextH : pad;
  const endY = unitH - (bottomTextH > 0 ? bottomTextH : pad);
  const availH = Math.max(200, endY - startY);
  const availW = Math.max(120, unitW - pad * 2);

  if (isGrid) {
    const slotW = (availW - gap) / 2;
    const slotH = (availH - gap) / 2;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        slots.push({
          index: r * 2 + c,
          x: pad + c * (slotW + gap),
          y: startY + r * (slotH + gap),
          w: slotW,
          h: slotH
        });
      }
    }
  } else {
    const slotW = availW;
    const slotH = (availH - gap * 3) / 4;
    for (let i = 0; i < 4; i++) {
      slots.push({
        index: i,
        x: pad,
        y: startY + i * (slotH + gap),
        w: slotW,
        h: slotH
      });
    }
  }

  return { slots, topTextH, bottomTextH, pad };
}

// ==================== 핵심 렌더링: renderUnit ====================
function drawUnitBackground(ctx, w, h, st) {
  ctx.save();
  if (st.bgType === 'solid') {
    ctx.fillStyle = st.bgColor;
    ctx.fillRect(0, 0, w, h);
  } else if (st.bgType === 'gradient') {
    let grad;
    if (st.gradDir === 'horizontal') grad = ctx.createLinearGradient(0, 0, w, 0);
    else if (st.gradDir === 'diagonal') grad = ctx.createLinearGradient(0, 0, w, h);
    else grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, st.gradStart);
    grad.addColorStop(1, st.gradEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (st.bgType === 'pattern') {
    ctx.fillStyle = st.patternBase;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = st.patternColor;
    ctx.strokeStyle = st.patternColor;

    if (st.patternStyle === 'dot') {
      const step = 36;
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (st.patternStyle === 'check') {
      const size = 48;
      ctx.globalAlpha = 0.55;
      for (let y = 0; y < h; y += size * 2) {
        ctx.fillRect(0, y, w, size);
      }
      for (let x = 0; x < w; x += size * 2) {
        ctx.fillRect(x, 0, size, h);
      }
      ctx.globalAlpha = 1;
    } else if (st.patternStyle === 'stripe') {
      const size = 32;
      ctx.globalAlpha = 0.45;
      for (let x = 0; x < w; x += size * 2) {
        ctx.fillRect(x, 0, size, h);
      }
      ctx.globalAlpha = 1;
    } else if (st.patternStyle === 'grid') {
      const step = 42;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = 0; y <= h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
    } else if (st.patternStyle === 'confetti') {
      const rand = mulberry32(20261227);
      const palette = [st.patternColor, '#F9A8D4', '#FDE68A', '#A5F3FC', '#C4B5FD', '#FCA5A5'];
      const count = Math.round((w * h) / 14500);
      for (let i = 0; i < count; i++) {
        const cx = rand() * w;
        const cy = rand() * h;
        const rot = rand() * Math.PI * 2;
        const color = palette[Math.floor(rand() * palette.length)];
        const shape = rand();
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.42 + rand() * 0.25;
        if (shape < 0.55) {
          ctx.fillRect(-6, -2.5, 12, 5);
        } else if (shape < 0.85) {
          ctx.beginPath();
          ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -5); ctx.lineTo(5, 4); ctx.lineTo(-5, 4);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
    }
  } else if (st.bgType === 'image') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    if (st.bgImage && st.bgImage.img) {
      const img = st.bgImage.img;
      const sc = Math.max(w / img.width, h / img.height);
      const dw = img.width * sc;
      const dh = img.height * sc;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
    if (st.bgOverlayOpacity > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${st.bgOverlayOpacity})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
  ctx.restore();
}

function drawFourPointStar(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.closePath();
  ctx.fill();
}

function drawUnitDecoration(ctx, w, h, st) {
  if (!st.decoStyle || st.decoStyle === 'none') return;
  ctx.save();
  ctx.strokeStyle = st.decoColor;
  ctx.fillStyle = st.decoColor;

  if (st.decoStyle === 'thin') {
    const m = 22;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(m, m, w - m * 2, h - m * 2);
  } else if (st.decoStyle === 'double') {
    const m1 = 20, m2 = 30;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(m1, m1, w - m1 * 2, h - m1 * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(m2, m2, w - m2 * 2, h - m2 * 2);
  } else if (st.decoStyle === 'film') {
    const holeW = 16;
    const holeH = 24;
    const step = 48;
    const margin = 14;
    ctx.globalAlpha = 0.85;
    for (let y = 26; y < h - 26; y += step) {
      roundRectPath(ctx, margin, y, holeW, holeH, 4);
      ctx.fill();
      roundRectPath(ctx, w - margin - holeW, y, holeW, holeH, 4);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (st.decoStyle === 'sparkles') {
    const rand = mulberry32(99123);
    const count = st.layout === 'grid2x2' ? 38 : 26;
    for (let i = 0; i < count; i++) {
      const sx = 24 + rand() * (w - 48);
      const sy = 24 + rand() * (h - 48);
      const sz = 6 + rand() * 11;
      ctx.globalAlpha = 0.45 + rand() * 0.45;
      drawFourPointStar(ctx, sx, sy, sz);
    }
    ctx.globalAlpha = 1;
  } else if (st.decoStyle === 'corners') {
    const m = 22, len = 36;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'square';
    ctx.beginPath();
    // TL
    ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
    // TR
    ctx.moveTo(w - m - len, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + len);
    // BL
    ctx.moveTo(m, h - m - len); ctx.lineTo(m, h - m); ctx.lineTo(m + len, h - m);
    // BR
    ctx.moveTo(w - m - len, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - len);
    ctx.stroke();
  }
  ctx.restore();
}

// ==================== 아래부터는 잘려 나간 부분을 새로 쓴 코드 ====================
const PX_PER_MM = 300 / 25.4;
const SUB_FONT = { 'Great Vibes': 'Montserrat', 'Dancing Script': 'Montserrat', 'Bagel Fat One': 'Gowun Dodum' };
const TITLE_WEIGHT = { 'Great Vibes': 400, 'Bagel Fat One': 400, 'Gowun Dodum': 400, 'Playfair Display': 600, 'JetBrains Mono': 600, 'Dancing Script': 600 };
const EMOJI_FALLBACK = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

function titleFont(st, size) {
  return `${TITLE_WEIGHT[st.fontFamily] || 700} ${size}px "${st.fontFamily}", "Noto Sans KR", ${EMOJI_FALLBACK}`;
}
function subFont(st, size) {
  return `500 ${size}px "${SUB_FONT[st.fontFamily] || st.fontFamily}", "Noto Sans KR", ${EMOJI_FALLBACK}`;
}

// {날짜} 는 그리는 날의 날짜로 바뀐다
function fillTokens(text) {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return (text || '').replace(/\{날짜\}/g, `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`).trim();
}

function drawTextStack(ctx, items, cx, top, bottom, maxW, st) {
  if (!items.length) return;
  const gap = 14;
  const total = items.reduce((a, it) => a + it.h, 0) + gap * (items.length - 1);
  const sc = Math.min(1, (bottom - top) / total);
  ctx.save();
  ctx.translate(cx, (top + bottom) / 2);
  ctx.scale(sc, sc);
  ctx.fillStyle = st.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = -total / 2;
  for (const it of items) {
    ctx.save();
    if (st.textShadow) {
      ctx.shadowColor = isDarkHex(st.textColor) ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
    }
    if (it.img) {
      const w = it.img.width * (it.h / it.img.height);
      const k = Math.min(1, maxW / w);
      ctx.drawImage(it.img, -w * k / 2, y + it.h * (1 - k) / 2, w * k, it.h * k);
    } else {
      ctx.font = it.font;
      // 폭을 넘으면 글자가 눌리지 않게 가로세로를 함께 줄인다
      const n = Array.from(it.text);
      const width = n.reduce((a, ch) => a + ctx.measureText(ch).width, 0) + (st.letterSpacing || 0) * (n.length - 1);
      const k = Math.min(1, maxW / sc / width);
      ctx.translate(0, y + it.h / 2);
      ctx.scale(k, k);
      drawTextWithSpacing(ctx, it.text, 0, 0, st.letterSpacing);
    }
    ctx.restore();
    y += it.h + gap;
  }
  ctx.restore();
}

// 글자 줄의 양옆에 놓인 스티커를 피해 쓸 수 있는 폭
function widthBetweenStickers(st, w, h, area, maxW) {
  let half = maxW / 2;
  for (const s of st.stickers || []) {
    const y = s.y * h, side = Math.abs(s.x - 0.5) * w;
    if (y + s.size / 2 < area[0] || y - s.size / 2 > area[1] || side < w * 0.25) continue;
    half = Math.min(half, side - s.size / 2 - 8);
  }
  return Math.max(half * 2, maxW * 0.4);
}

function drawUnitText(ctx, w, h, st, metrics) {
  const { topTextH, bottomTextH, pad } = metrics;
  const maxW = w - pad * 1.4;
  const title = fillTokens(st.titleText);
  const sub = fillTokens(st.subText);
  const logo = st.logoImage && st.logoImage.img ? [{ img: st.logoImage.img, h: st.logoSize }] : [];
  const titleItem = title ? [{ text: title, h: st.titleSize, font: titleFont(st, st.titleSize) }] : [];
  const subItem = sub ? [{ text: sub, h: st.subSize, font: subFont(st, st.subSize) }] : [];
  const edge = Math.min(34, pad * 0.75);
  const topArea = [edge, topTextH - 10];
  const bottomArea = [h - bottomTextH + 10, h - edge];
  const fit = area => widthBetweenStickers(st, w, h, area, maxW);
  if (st.textPosition === 'split') {
    drawTextStack(ctx, titleItem, w / 2, topArea[0], topArea[1], fit(topArea), st);
    drawTextStack(ctx, [...logo, ...subItem], w / 2, bottomArea[0], bottomArea[1], fit(bottomArea), st);
  } else {
    const area = st.textPosition === 'top' ? topArea : bottomArea;
    drawTextStack(ctx, [...logo, ...titleItem, ...subItem], w / 2, area[0], area[1], fit(area), st);
  }
}

// ---------- 사진 필터: 아이패드 사파리는 ctx.filter 를 쓸 수 없어 픽셀로 계산한다 ----------
function filterMatrix(css) {
  let m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const apply = n => {
    const o = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        o.push(n[r * 4] * m[c] + n[r * 4 + 1] * m[4 + c] + n[r * 4 + 2] * m[8 + c] + (c === 3 ? n[r * 4 + 3] : 0));
      }
    }
    m = o;
  };
  const re = /([a-z-]+)\((-?[\d.]+)(%|deg)?\)/g;
  let f;
  while ((f = re.exec(css))) {
    const v = f[3] === '%' ? f[2] / 100 : +f[2];
    if (f[1] === 'brightness') apply([v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0]);
    else if (f[1] === 'contrast') { const t = 127.5 * (1 - v); apply([v, 0, 0, t, 0, v, 0, t, 0, 0, v, t]); }
    else if (f[1] === 'saturate' || f[1] === 'grayscale') {
      const s = f[1] === 'saturate' ? v : 1 - v;
      const R = 0.213 * (1 - s), G = 0.715 * (1 - s), B = 0.072 * (1 - s);
      apply([R + s, G, B, 0, R, G + s, B, 0, R, G, B + s, 0]);
    } else if (f[1] === 'sepia') {
      const k = 1 - v;
      apply([0.393 + 0.607 * k, 0.769 * v, 0.189 * v, 0, 0.349 * v, 0.686 + 0.314 * k, 0.168 * v, 0, 0.272 * v, 0.534 * v, 0.131 + 0.869 * k, 0]);
    } else if (f[1] === 'hue-rotate') {
      const c = Math.cos(v * Math.PI / 180), s = Math.sin(v * Math.PI / 180);
      apply([
        0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0,
        0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283, 0,
        0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0]);
    }
  }
  return m;
}

const filteredCache = new WeakMap(); // 사진 -> { id, canvas } (마지막 필터 하나만 보관)
function filteredImage(img, filterId) {
  const f = FILTERS.find(x => x.id === filterId);
  if (!f || f.id === 'none') return img;
  const hit = filteredCache.get(img);
  if (hit && hit.id === filterId) return hit.canvas;
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0);
  const data = cx.getImageData(0, 0, c.width, c.height);
  const d = data.data, m = filterMatrix(f.css);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    d[i] = m[0] * r + m[1] * g + m[2] * b + m[3];
    d[i + 1] = m[4] * r + m[5] * g + m[6] * b + m[7];
    d[i + 2] = m[8] * r + m[9] * g + m[10] * b + m[11];
  }
  cx.putImageData(data, 0, 0);
  filteredCache.set(img, { id: filterId, canvas: c });
  return c;
}

// ---------- 사진 칸 ----------
function photoFit(photo, slot) {
  const sc = Math.max(slot.w / photo.img.width, slot.h / photo.img.height) * (photo.zoom || 1);
  const dw = photo.img.width * sc, dh = photo.img.height * sc;
  const mx = (dw - slot.w) / 2, my = (dh - slot.h) / 2;
  return {
    dw, dh,
    ox: Math.max(-mx, Math.min(mx, photo.offsetX || 0)),
    oy: Math.max(-my, Math.min(my, photo.offsetY || 0))
  };
}

function drawPlaceholder(ctx, slot, mode) {
  const { x, y, w, h, index } = slot;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  const tones = [['#DCE3EA', '#C4CED8'], ['#E6DFDA', '#D2C8C0'], ['#DDE5DF', '#C5D1C8'], ['#E3DEE8', '#CDC5D6']][index];
  g.addColorStop(0, tones[0]);
  g.addColorStop(1, tones[1]);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  if (mode === 'sample') {
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    const people = [[0.5], [0.36, 0.64], [0.42], [0.34, 0.66]][index];
    const r = Math.min(w, h) * 0.17;
    for (const p of people) {
      ctx.beginPath();
      ctx.arc(x + w * p, y + h * 0.47, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + w * p, y + h * 1.03, r * 1.75, h * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(31,41,55,0.5)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 40px Inter, "Noto Sans KR", sans-serif';
    ctx.fillText(String(index + 1), x + w / 2, y + h / 2 - 20);
    ctx.font = '500 22px Inter, "Noto Sans KR", sans-serif';
    ctx.fillText('눌러서 사진 넣기', x + w / 2, y + h / 2 + 26);
  }
}

function drawUnitPhotos(ctx, st, metrics, o) {
  for (const slot of metrics.slots) {
    const photo = o.photos && o.photos[slot.index];
    ctx.save();
    roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, st.cornerRadius);
    if (o.transparent) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.fill();
    } else {
      ctx.clip();
      if (photo && photo.img) {
        const f = photoFit(photo, slot);
        ctx.drawImage(filteredImage(photo.img, o.filter),
          slot.x + (slot.w - f.dw) / 2 + f.ox, slot.y + (slot.h - f.dh) / 2 + f.oy, f.dw, f.dh);
      } else {
        drawPlaceholder(ctx, slot, o.placeholder);
      }
    }
    ctx.restore();
    if (st.photoBorderWidth > 0) {
      ctx.save();
      ctx.strokeStyle = st.photoBorderColor;
      ctx.lineWidth = st.photoBorderWidth;
      roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, st.cornerRadius);
      ctx.stroke();
      ctx.restore();
    }
    if (o.activeSlot === slot.index) {
      ctx.save();
      ctx.strokeStyle = '#4F46E5';
      ctx.lineWidth = 6;
      roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, st.cornerRadius);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ---------- 스티커 (x, y 는 0..1 비율, size 는 폭) ----------
function drawUnitStickers(ctx, w, h, st, selectedId) {
  for (const s of st.stickers || []) {
    ctx.save();
    ctx.translate(s.x * w, s.y * h);
    ctx.rotate((s.rotation || 0) * Math.PI / 180);
    let hh = s.size;
    if (s.type === 'image') {
      const img = s.img || imageCache.get(s.content);
      if (img) {
        hh = s.size * img.height / img.width;
        ctx.drawImage(img, -s.size / 2, -hh / 2, s.size, hh);
      }
    } else {
      ctx.font = `${s.size}px ${EMOJI_FALLBACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1F2937';
      ctx.fillText(s.content, 0, s.size * 0.06);
    }
    if (selectedId && s.id === selectedId) {
      ctx.strokeStyle = '#4F46E5';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(-s.size / 2 - 8, -hh / 2 - 8, s.size + 16, hh + 16);
    }
    ctx.restore();
  }
}

// ==================== 용지 한 장: 기기마다 다른 크기·여백·위치에 맞춘다 ====================
// 디자인 값은 CP1500 엽서 기준이고, 다른 용지에서는 같은 비율로 줄이거나 늘린다.
function sheetGeometry(st, profile, full) {
  const paperW = Math.round(profile.paperW * PX_PER_MM);
  const H = Math.round(profile.paperH * PX_PER_MM);
  const ref = LAYOUTS[st.layout];
  const cols = st.layout === 'double' ? 2 : 1;
  const uw = st.layout === 'grid2x2' ? paperW : paperW / 2;
  const W = st.layout === 'single' && !full ? Math.round(uw) : paperW;
  const m = profile.margin * PX_PER_MM;
  const ox = profile.offsetX * PX_PER_MM;
  const oy = profile.offsetY * PX_PER_MM;
  const cw = uw - m * 2, ch = H - m * 2;
  const s = Math.min(cw / ref.unitW, ch / ref.unitH);
  const units = [];
  for (let i = 0; i < cols; i++) units.push({ x: i * uw + ox, y: oy });
  return { W, H, uw, m, ox, oy, s, vw: cw / s, vh: ch / s, units, metrics: getUnitMetrics(cw / s, ch / s, st) };
}

/** o: { photos, filter, placeholder:'edit'|'sample', scale, full, cutLine, bleed, transparent, activeSlot, selectedSticker } */
function renderSheet(canvas, st, profile, o = {}) {
  const g = sheetGeometry(st, profile, o.full);
  const k = o.scale || 1;
  const cw = Math.round(g.W * k), ch = Math.round(g.H * k);
  if (canvas.width !== cw) canvas.width = cw;
  if (canvas.height !== ch) canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  if (!o.transparent) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, g.W, g.H); }

  const e = Math.ceil(Math.max(Math.abs(g.ox), Math.abs(g.oy)));
  g.units.forEach((u, i) => {
    const left = i === 0 ? 0 : u.x;
    const right = i === g.units.length - 1 && st.layout !== 'single' ? g.W : u.x + g.uw;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, right - left, g.H);
    ctx.clip();
    ctx.translate(u.x, u.y);
    ctx.save();
    ctx.translate(-e, -e);
    drawUnitBackground(ctx, g.uw + e * 2, g.H + e * 2, st);
    ctx.restore();
    ctx.translate(g.m, g.m);
    ctx.scale(g.s, g.s);
    drawUnitDecoration(ctx, g.vw, g.vh, st);
    drawUnitPhotos(ctx, st, g.metrics, o);
    drawUnitText(ctx, g.vw, g.vh, st, g.metrics);
    drawUnitStickers(ctx, g.vw, g.vh, st, o.selectedSticker);
    ctx.restore();
  });

  if (o.cutLine && (st.layout === 'double' || (st.layout === 'single' && o.full))) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,120,120,0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(g.uw + g.ox, 0);
    ctx.lineTo(g.uw + g.ox, g.H);
    ctx.stroke();
    ctx.restore();
  }
  if (o.bleed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239,68,68,0.8)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(BLEED_PX, BLEED_PX, g.W - BLEED_PX * 2, g.H - BLEED_PX * 2);
    ctx.restore();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return g;
}

// 프린터가 가장자리를 몇 mm 잘라 내는지 재는 시험지
function renderTestPage(canvas, profile) {
  const W = canvas.width = Math.round(profile.paperW * PX_PER_MM);
  const H = canvas.height = Math.round(profile.paperH * PX_PER_MM);
  const ctx = canvas.getContext('2d');
  const colors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#111827', '#EC4899', '#0EA5E9'];
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 1; i <= 8; i++) {
    const d = i * PX_PER_MM;
    ctx.strokeStyle = ctx.fillStyle = colors[i - 1];
    ctx.lineWidth = 2;
    ctx.strokeRect(d, d, W - d * 2, H - d * 2);
  }
  // 숫자는 선이 없는 안쪽에 적고, 같은 색 선까지 이어 준다
  ctx.font = '700 26px Inter, sans-serif';
  const inner = 11 * PX_PER_MM;
  for (let i = 1; i <= 8; i++) {
    const d = i * PX_PER_MM, step = (i - 4.5) * 34;
    ctx.strokeStyle = ctx.fillStyle = colors[i - 1];
    const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    line(d, H / 2 + step, inner - 18, H / 2 + step); ctx.fillText(i, inner, H / 2 + step);
    line(W - d, H / 2 + step, W - inner + 18, H / 2 + step); ctx.fillText(i, W - inner, H / 2 + step);
    line(W / 2 + step, d, W / 2 + step, inner - 18); ctx.fillText(i, W / 2 + step, inner);
    line(W / 2 + step, H - d, W / 2 + step, H - inner + 18); ctx.fillText(i, W / 2 + step, H - inner);
  }
  ctx.fillStyle = '#1F2937';
  ctx.save();
  const k = Math.min(1, W / 1181);
  ctx.translate(W / 2, H * 0.3);
  ctx.scale(k, k);
  ctx.font = '700 44px "Noto Sans KR", sans-serif';
  ctx.fillText('인쇄 맞춤 시험지', 0, 0);
  ctx.font = '500 27px "Noto Sans KR", sans-serif';
  ctx.fillText(`${profile.name} · ${profile.paperW}×${profile.paperH}mm`, 0, 52);
  ctx.fillText('네 변마다 보이지 않는 선이 몇 개인지 세어', 0, 118);
  ctx.fillText('기기 설정의 "잘린 폭"에 적으세요', 0, 156);
  ctx.restore();
  const half = 15 * PX_PER_MM;
  ctx.strokeStyle = '#1F2937';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - half, H * 0.72); ctx.lineTo(W / 2 + half, H * 0.72);
  for (const x of [-half, half]) { ctx.moveTo(W / 2 + x, H * 0.72 - 14); ctx.lineTo(W / 2 + x, H * 0.72 + 14); }
  ctx.stroke();
  ctx.font = '500 26px "Noto Sans KR", sans-serif';
  ctx.fillText('자로 재면 30mm', W / 2, H * 0.72 + 42);
}

// ==================== 글꼴 / 저장용 변환 ====================
function ensureFonts(st) {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  const load = Promise.all([
    document.fonts.load(titleFont(st, 40), fillTokens(st.titleText) || 'A'),
    document.fonts.load(subFont(st, 20), (fillTokens(st.subText) || '0') + '0123456789'),
    document.fonts.load('500 20px "Noto Sans KR"', fillTokens(st.titleText + st.subText) || '가')
  ]).catch(() => {});
  return Promise.race([load, new Promise(r => setTimeout(r, 4000))]);
}

// 실행 중에만 쓰는 이미지 객체를 떼고 저장할 수 있는 형태로
function serializeDesign(st) {
  const out = {};
  for (const key of Object.keys(createBaseDesign())) {
    if (key === 'bgImage' || key === 'logoImage' || key === 'stickers') continue;
    out[key] = st[key];
  }
  out.bgImageDataUrl = st.bgImage ? st.bgImage.dataUrl : null;
  out.logoImageDataUrl = st.logoImage ? st.logoImage.dataUrl : null;
  out.stickers = (st.stickers || []).map(({ img, ...s }) => ({ ...s }));
  return out;
}

// 저장된 값에서 그릴 수 있는 디자인으로. 모르는 값은 기본값으로 둔다.
async function hydrateDesign(raw) {
  const base = createBaseDesign();
  const st = { ...base };
  for (const key of Object.keys(base)) {
    if (raw[key] !== undefined && raw[key] !== null && typeof raw[key] === typeof base[key] && base[key] !== null) st[key] = raw[key];
  }
  if (!LAYOUTS[st.layout]) st.layout = 'double';
  const load = async url => {
    if (typeof url !== 'string' || !url.startsWith('data:image/')) return null;
    const img = await loadImageFromSrc(url);
    return img ? { img, dataUrl: url } : null;
  };
  st.bgImage = await load(raw.bgImageDataUrl);
  st.logoImage = await load(raw.logoImageDataUrl);
  st.stickers = (Array.isArray(raw.stickers) ? raw.stickers : []).map(s => ({ ...s }));
  for (const s of st.stickers) if (s.type === 'image') await loadImageFromSrc(s.content);
  return st;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('이미지를 만들지 못했습니다.'))), type, quality));
}
