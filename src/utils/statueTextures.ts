import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawCracks(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  count: number,
  strokeStyle: string,
  lineWidth: number
) {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < count; i++) {
    let x = rand() * size;
    let y = rand() * size;
    let angle = rand() * Math.PI * 2;
    const steps = 6 + Math.floor(rand() * 14);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      angle += (rand() - 0.5) * 1.1;
      const len = 8 + rand() * 24;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export interface StatueTextureSet {
  graniteMap: THREE.CanvasTexture;
  graniteBump: THREE.CanvasTexture;
  graniteRough: THREE.CanvasTexture;
  throneMap: THREE.CanvasTexture;
  throneBump: THREE.CanvasTexture;
  faceMap: THREE.CanvasTexture;
  crimsonIris: THREE.CanvasTexture;
  blueIris: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(tex: THREE.CanvasTexture, repeatX = 2, repeatY = 2, isColor = true) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeGraniteCanvas(size: number, seed: number, withMoss: boolean, brightnessBias = 0) {
  const rand = mulberry32(seed);
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  // Base cool weathered granite tone
  const baseR = 98 + brightnessBias;
  const baseG = 110 + brightnessBias;
  const baseB = 122 + brightnessBias;
  cctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  cctx.fillRect(0, 0, size, size);

  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, size, size);

  rctx.fillStyle = 'rgb(205,205,205)';
  rctx.fillRect(0, 0, size, size);

  // Broad mottled clouds
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 44;
    const dark = rand() > 0.45;
    const alpha = 0.04 + rand() * 0.07;

    const grad = cctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, dark ? `rgba(30,38,48,${alpha})` : `rgba(170,185,198,${alpha})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    cctx.fillStyle = grad;
    cctx.fillRect(x - r, y - r, r * 2, r * 2);

    const bgrad = bctx.createRadialGradient(x, y, 0, x, y, r);
    bgrad.addColorStop(0, dark ? `rgba(75,75,75,${alpha * 2.2})` : `rgba(190,190,190,${alpha * 2.0})`);
    bgrad.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bgrad;
    bctx.fillRect(x - r, y - r, r * 2, r * 2);

    const rgrad = rctx.createRadialGradient(x, y, 0, x, y, r);
    rgrad.addColorStop(0, dark ? 'rgba(238,238,238,0.18)' : 'rgba(155,155,155,0.16)');
    rgrad.addColorStop(1, 'rgba(205,205,205,0)');
    rctx.fillStyle = rgrad;
    rctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine mineral grain & pitting
  const cData = cctx.getImageData(0, 0, size, size);
  const bData = bctx.getImageData(0, 0, size, size);
  const rData = rctx.getImageData(0, 0, size, size);
  for (let i = 0; i < cData.data.length; i += 4) {
    const n = (rand() - 0.5) * 30;
    const pit = rand() < 0.015 ? -36 : 0;
    cData.data[i] = Math.min(255, Math.max(0, cData.data[i] + n + pit));
    cData.data[i + 1] = Math.min(255, Math.max(0, cData.data[i + 1] + n + pit));
    cData.data[i + 2] = Math.min(255, Math.max(0, cData.data[i + 2] + n + pit * 0.9));

    const bn = Math.min(255, Math.max(0, bData.data[i] + n * 1.4 + pit * 2.2));
    bData.data[i] = bn;
    bData.data[i + 1] = bn;
    bData.data[i + 2] = bn;

    const rn = Math.min(255, Math.max(120, rData.data[i] - n * 0.6 + (pit ? 30 : 0)));
    rData.data[i] = rn;
    rData.data[i + 1] = rn;
    rData.data[i + 2] = rn;
  }
  cctx.putImageData(cData, 0, 0);
  bctx.putImageData(bData, 0, 0);
  rctx.putImageData(rData, 0, 0);

  // Subtle carved hairline fractures
  drawCracks(cctx, size, rand, 18, 'rgba(18, 24, 30, 0.55)', 1.3);
  drawCracks(cctx, size, rand, 10, 'rgba(180, 194, 206, 0.16)', 0.9);
  drawCracks(bctx, size, rand, 18, 'rgba(20, 20, 20, 0.85)', 2.0);
  drawCracks(rctx, size, rand, 18, 'rgba(248, 248, 248, 0.65)', 1.6);

  // Subtle damp moss near the lower edge for throne & robe hems
  if (withMoss) {
    for (let i = 0; i < 65; i++) {
      const x = rand() * size;
      const y = size * (0.52 + rand() * 0.48);
      const r = 8 + rand() * 26;
      const g = cctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(48, 62, 34, ${0.18 + rand() * 0.22})`);
      g.addColorStop(1, 'rgba(48, 62, 34, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  return { colorCanvas, bumpCanvas, roughCanvas };
}

function makeFaceMap(size: number): THREE.CanvasTexture {
  const base = makeGraniteCanvas(size, 407, false, 18);
  const ctx = base.colorCanvas.getContext('2d')!;

  // Darken subtle weathered streaks descending below the eyes (iconic look)
  const addTearStreak = (xPct: number, yStartPct: number, lenPct: number, alpha: number) => {
    const x = xPct * size;
    const y0 = yStartPct * size;
    const y1 = (yStartPct + lenPct) * size;
    const g = ctx.createLinearGradient(x, y0, x, y1);
    g.addColorStop(0, `rgba(10, 14, 18, ${alpha})`);
    g.addColorStop(0.5, `rgba(18, 22, 26, ${alpha * 0.65})`);
    g.addColorStop(1, 'rgba(18, 22, 26, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = size * 0.012;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.bezierCurveTo(x - 4, y0 + (y1 - y0) * 0.35, x + 5, y0 + (y1 - y0) * 0.7, x - 2, y1);
    ctx.stroke();
  };

  addTearStreak(0.31, 0.45, 0.26, 0.6);
  addTearStreak(0.34, 0.47, 0.21, 0.45);
  addTearStreak(0.69, 0.45, 0.26, 0.6);
  addTearStreak(0.66, 0.47, 0.21, 0.45);

  const tex = new THREE.CanvasTexture(base.colorCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeIrisTexture(mode: 'crimson' | 'blue'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.fillStyle = '#030508';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(half, half, 1, half, half, half * 0.85);
  if (mode === 'crimson') {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.14, '#ffe1e1');
    grad.addColorStop(0.28, '#ff3144');
    grad.addColorStop(0.55, '#a8071a');
    grad.addColorStop(0.82, '#2a0006');
    grad.addColorStop(1, '#020406');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.14, '#d8f6ff');
    grad.addColorStop(0.28, '#38bdf8');
    grad.addColorStop(0.55, '#0369a1');
    grad.addColorStop(0.82, '#082036');
    grad.addColorStop(1, '#020406');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle iris energy rays
  ctx.save();
  ctx.translate(half, half);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.strokeStyle =
      mode === 'crimson' ? 'rgba(255, 190, 190, 0.28)' : 'rgba(186, 238, 255, 0.32)';
    ctx.lineWidth = i % 2 === 0 ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.lineTo(Math.cos(a) * (24 + (i % 3) * 8), Math.sin(a) * (24 + (i % 3) * 8));
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStatueTextures(): StatueTextureSet {
  const main = makeGraniteCanvas(256, 1337, false, 6);
  const throne = makeGraniteCanvas(256, 9001, true, -10);

  const graniteMap = configureTexture(new THREE.CanvasTexture(main.colorCanvas), 2, 2, true);
  const graniteBump = configureTexture(new THREE.CanvasTexture(main.bumpCanvas), 2, 2, false);
  const graniteRough = configureTexture(new THREE.CanvasTexture(main.roughCanvas), 2, 2, false);

  const throneMap = configureTexture(new THREE.CanvasTexture(throne.colorCanvas), 1, 1, true);
  const throneBump = configureTexture(new THREE.CanvasTexture(throne.bumpCanvas), 1, 1, false);

  const faceMap = makeFaceMap(256);
  const crimsonIris = makeIrisTexture('crimson');
  const blueIris = makeIrisTexture('blue');

  return {
    graniteMap,
    graniteBump,
    graniteRough,
    throneMap,
    throneBump,
    faceMap,
    crimsonIris,
    blueIris,
    dispose: () => {
      graniteMap.dispose();
      graniteBump.dispose();
      graniteRough.dispose();
      throneMap.dispose();
      throneBump.dispose();
      faceMap.dispose();
      crimsonIris.dispose();
      blueIris.dispose();
    },
  };
}
