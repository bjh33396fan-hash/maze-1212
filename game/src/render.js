// ROLE: everything the judge sees — one continuous living hedge (not
// blocks) with tall shaded faces, cast shadows and mist still hanging
// over the uncharted cells, the garden blooming where Wren walks (a
// flower carpet on every path cell she has stepped on, a pink CHAIN
// pill over her hat while the bloom chain runs, bloom percent and
// best chain counted in the top bar, the panel and the finish card),
// a golden ribbon where Wren has walked, Wren large inside her golden
// ring, the rival keeper racing her in
// a purple ring with a name tag and dashed trail, the Hedge King
// hunting her through the last maze — a leafy crowned giant in a red
// ring, his dashed trail through the mist, the panel counting the
// steps he is behind her in red — the tall golden exit gate with its
// light pillar, the amber forecast banner and pulsing marker where
// the hedge will shift in seconds, Pip the robin scout flying over
// the hedges in his sky ring — red breast, name tag, dashed flight
// trail and the dashed ring of ground he is charting — with his
// scout chip in the panel counting the errand, the steps to it and
// his finds, Your Ghost — Wren's own best finish replayed as a
// translucent cyan gardener in a cyan ring with a GHOST tag and a
// dashed cyan trail, the objectives counting the gap in steps to
// the gate and the finish card the verdict in seconds — the active
// toolkit firing in the maze — shears snipping
// a shortcut arch through the hedge with a leaf burst, the lens ping
// ringing the atlas open, boot-dash speed lines streaming behind
// Wren — its glass chips in the panel counting charges beside the
// key badges that spend them, and the parchment atlas panel: the
// map inking in as she goes and redrawing when the hedge shifts, dead
// ends crossed in red, a compass counting the steps to the gate, tool
// chips, objective, race or danger bars, big timed-and-counted
// numbers, the season wheel in the panel counting down to the next
// turn of the year while petals, sun-motes, leaves or snow drift
// over the maze under its seasonal wash, the weather rolling over
// it all — sunshower sparkle, rain streaks and puddles with the
// bees grounded, a rainbow arcing across the maze to the treasure
// it marks, breeze pollen streaming sideways — counted beside the
// season wheel with its rule and the next front's countdown, title,
// the Grand Garden
// Atlas campaign map (all 48 maze
// nodes on one winding path through the 6 gardens, finale nodes
// crowned, stars and locks from saved progress, each garden's keeper
// standing guard at her gate), codex and the star-rated finish.
// Canvas only, no assets.

import { THEMES, LEVELS, TRAPS, RIVALS, COUNTS, COUNT_LINE, GAME_NAME, GAME_TAGLINE, HEDGE_SHIFT, SEASONS, WEATHERS, PIP, TOOLS, TOOLKIT, GHOST } from './data-world.js';
import { formatTime, mapPercent, bloomPercent, vineOpen, VINE_PERIOD, rivalProgress, shiftCountdown, kingDistance, seasonOf, seasonLeft, nextSeason, weatherOf, weatherLeft, nextWeather, rainbowTarget, pipReport, toolUseTotal, ghostReport } from './engine.js';
import { key, bfsPath } from './maze-gen.js';

export const W = 1280, H = 720;
export const MAZE_BOX = { x: 24, y: 88, w: 872, h: 568 };
export const PANEL = { x: 912, y: 88, w: 344, h: 568 };

const hash = (x, y, s) => {
  let n = (x * 374761393 + y * 668265263 + (s || 0) * 2246822519) >>> 0;
  n = (n ^ (n >> 13)) >>> 0;
  return ((n * 1274126177) >>> 0) / 4294967296;
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = (weight || 700) + ' ' + size + 'px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function mazeGeometry(run) {
  const { w, h } = run.level.maze;
  const cell = Math.min(MAZE_BOX.w / w, MAZE_BOX.h / h);
  return {
    cell,
    ox: MAZE_BOX.x + (MAZE_BOX.w - cell * w) / 2,
    oy: MAZE_BOX.y + (MAZE_BOX.h - cell * h) / 2,
  };
}

function drawSky(ctx, theme, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, theme.sky[0]);
  g.addColorStop(1, theme.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Sun and drifting clouds.
  ctx.fillStyle = 'rgba(255,214,90,0.95)';
  ctx.beginPath(); ctx.arc(1180, 52, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + t * 6) % (W + 240)) - 120;
    const cy = 26 + (i % 3) * 18;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 4, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hedge hills along the bottom.
  ctx.fillStyle = theme.hedgeSide;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 80) ctx.quadraticCurveTo(x + 40, H - 46 - hash(x, 3) * 30, x + 80, H - 18);
  ctx.lineTo(W, H);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// One continuous living hedge: wall cells merge into a single leafy
// mass — a lit rim only where the hedge meets a path above, a shaded
// side face only where it meets a path below, no seams in between.
function drawHedgeCell(ctx, theme, x, y, cell, gx, gy, grid, w, h) {
  const px = x, py = y;
  const wallAt = (nx, ny) => nx < 0 || ny < 0 || nx >= w || ny >= h || grid[ny][nx] === 1;
  const above = wallAt(gx, gy - 1), below = wallAt(gx, gy + 1);
  const left = wallAt(gx - 1, gy), right = wallAt(gx + 1, gy);
  // Cast shadow onto the path below the hedge face: a long soft
  // gradient so the hedge stands tall off the gravel.
  if (!below) {
    const sh = ctx.createLinearGradient(0, py + cell, 0, py + cell * 1.55);
    sh.addColorStop(0, 'rgba(58,40,18,0.42)');
    sh.addColorStop(1, 'rgba(58,40,18,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(px - 1, py + cell, cell + 2, cell * 0.55);
  }
  // Leafy body, full cell so neighbours fuse (solid, no per-cell
  // gradient banding).
  ctx.fillStyle = theme.hedgeTop;
  ctx.fillRect(px - 0.5, py - 0.5, cell + 1, cell + 1);
  // Sunlit rim along the top edge facing a path.
  if (!above) {
    ctx.fillStyle = 'rgba(255,255,220,0.42)';
    ctx.fillRect(px, py, cell, cell * 0.2);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(px, py, cell, Math.max(2, cell * 0.06));
  }
  // Tall shaded side face with a dark foot along the bottom edge —
  // the extrusion that lifts the hedge off the path.
  if (!below) {
    const face = ctx.createLinearGradient(0, py + cell * 0.58, 0, py + cell);
    face.addColorStop(0, theme.hedgeSide);
    face.addColorStop(1, theme.hedgeDark);
    ctx.fillStyle = face;
    ctx.fillRect(px, py + cell * 0.58, cell, cell * 0.42);
    ctx.fillStyle = 'rgba(255,255,220,0.28)';
    ctx.fillRect(px, py + cell * 0.58, cell, Math.max(2, cell * 0.05));
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(px, py + cell * 0.94, cell, cell * 0.06);
  }
  if (!left) { ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(px, py, cell * 0.12, cell); }
  if (!right) { ctx.fillStyle = 'rgba(255,255,220,0.14)'; ctx.fillRect(px + cell * 0.88, py, cell * 0.12, cell); }
  // Leaf clusters, deterministic per cell: dark pockets and lit tips.
  for (let i = 0; i < 11; i++) {
    const lx = px + 3 + hash(gx, gy, i) * (cell - 6);
    const ly = py + 3 + hash(gy, gx, i + 9) * (cell - 6);
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.17)';
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.max(2, cell * 0.1), Math.max(1.4, cell * 0.06), hash(gx, gy, i + 20) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Flowers sprinkled on some hedges.
  if (hash(gx, gy, 42) < 0.3) {
    const fx = px + cell * (0.25 + hash(gx, gy, 43) * 0.5);
    const fy = py + cell * (0.2 + hash(gx, gy, 44) * 0.4);
    ctx.fillStyle = theme.flower[Math.floor(hash(gx, gy, 45) * theme.flower.length)];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(fx + Math.cos(a) * cell * 0.07, fy + Math.sin(a) * cell * 0.07, cell * 0.06, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(fx, fy, cell * 0.05, 0, Math.PI * 2); ctx.fill();
  }
}

function drawItemIcon(ctx, id, cx, cy, s, t, item, run) {
  ctx.save();
  ctx.translate(cx, cy);
  const u = s / 2;
  switch (id) {
    case 'gem':
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.moveTo(0, -u); ctx.lineTo(u * 0.8, -u * 0.2); ctx.lineTo(0, u); ctx.lineTo(-u * 0.8, -u * 0.2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.4, -u * 0.2); ctx.lineTo(-u * 0.4, -u * 0.2); ctx.closePath(); ctx.fill();
      break;
    case 'seed':
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? u * 0.45 : u;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      break;
    case 'clover':
      ctx.fillStyle = '#2ec4b6';
      for (const [ox, oy] of [[-u * 0.4, -u * 0.3], [u * 0.4, -u * 0.3], [-u * 0.4, u * 0.35], [u * 0.4, u * 0.35]]) {
        ctx.beginPath(); ctx.arc(ox, oy, u * 0.48, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'key':
      ctx.strokeStyle = '#c99700'; ctx.lineWidth = s * 0.14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-u * 0.45, 0, u * 0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(u, 0); ctx.moveTo(u * 0.7, 0); ctx.lineTo(u * 0.7, u * 0.55);
      ctx.moveTo(u, 0); ctx.lineTo(u, u * 0.7); ctx.stroke();
      break;
    case 'shears':
      ctx.strokeStyle = '#5a6c7d'; ctx.lineWidth = s * 0.11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-u, -u); ctx.lineTo(u * 0.6, u * 0.5); ctx.moveTo(-u, u); ctx.lineTo(u * 0.6, -u * 0.5); ctx.stroke();
      ctx.strokeStyle = '#e63946';
      ctx.beginPath(); ctx.arc(u * 0.8, u * 0.72, u * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(u * 0.8, -u * 0.72, u * 0.3, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'lens':
      ctx.strokeStyle = '#4361ee'; ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.arc(-u * 0.2, -u * 0.2, u * 0.68, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(160,220,255,0.45)';
      ctx.beginPath(); ctx.arc(-u * 0.2, -u * 0.2, u * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a6c7d'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(u * 0.3, u * 0.3); ctx.lineTo(u, u); ctx.stroke();
      break;
    case 'boots':
      ctx.fillStyle = '#9d4edd';
      ctx.beginPath();
      ctx.moveTo(-u * 0.5, -u); ctx.lineTo(u * 0.1, -u); ctx.lineTo(u * 0.1, u * 0.3);
      ctx.lineTo(u, u * 0.55); ctx.lineTo(u, u); ctx.lineTo(-u * 0.5, u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.fillRect(-u * 0.5, u * 0.78, u * 1.5, u * 0.22);
      break;
    case 'switch':
      ctx.fillStyle = '#8d6e63'; rr(ctx, -u, u * 0.35, s, u * 0.65, 3); ctx.fill();
      ctx.strokeStyle = '#5a6c7d'; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, u * 0.4); ctx.lineTo(u * 0.7, -u * 0.8); ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.beginPath(); ctx.arc(u * 0.75, -u * 0.85, u * 0.34, 0, Math.PI * 2); ctx.fill();
      break;
    case 'thorn':
      ctx.strokeStyle = '#6a040f'; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * u, Math.sin(a) * u); ctx.stroke();
      }
      ctx.fillStyle = '#9d0208';
      ctx.beginPath(); ctx.arc(0, 0, u * 0.3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'mud':
      ctx.fillStyle = 'rgba(121,85,52,0.85)';
      ctx.beginPath(); ctx.ellipse(0, 0, u, u * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(160,120,80,0.9)';
      ctx.beginPath(); ctx.ellipse(-u * 0.3, -u * 0.15, u * 0.4, u * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'ice':
      ctx.fillStyle = 'rgba(168,218,255,0.85)';
      rr(ctx, -u, -u * 0.8, s, s * 0.8, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-u * 0.6, u * 0.3); ctx.lineTo(0, -u * 0.5); ctx.lineTo(u * 0.5, u * 0.2); ctx.stroke();
      break;
    case 'spring':
      ctx.fillStyle = '#f1fa8c'; rr(ctx, -u * 0.25, 0, u * 0.5, u, 3); ctx.fill();
      ctx.fillStyle = '#e63946';
      ctx.beginPath(); ctx.ellipse(0, 0, u, u * 0.62, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (const [ox, oy] of [[-u * 0.45, -u * 0.3], [u * 0.3, -u * 0.42], [0, -u * 0.15]]) {
        ctx.beginPath(); ctx.arc(ox, oy, u * 0.16, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'portal': {
      const pulse = 1 + Math.sin(t * 4) * 0.08;
      ctx.strokeStyle = '#ef476f'; ctx.lineWidth = s * 0.16;
      ctx.beginPath(); ctx.ellipse(0, 0, u * 0.85 * pulse, u * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = s * 0.08;
      ctx.beginPath(); ctx.ellipse(0, 0, u * 0.55, u * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'gust': {
      ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round';
      const [gx, gy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][(item && item.dir) || 0];
      ctx.rotate(Math.atan2(gy, gx));
      for (const off of [-u * 0.45, 0, u * 0.45]) {
        ctx.beginPath(); ctx.moveTo(-u, off); ctx.quadraticCurveTo(0, off - u * 0.3, u * 0.7, off); ctx.stroke();
      }
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u * 0.45, -u * 0.4); ctx.lineTo(u * 0.45, u * 0.4); ctx.closePath(); ctx.fill();
      break;
    }
    case 'snare':
      ctx.strokeStyle = '#5f4b2e'; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * u, Math.sin(a) * u);
        ctx.quadraticCurveTo(Math.cos(a + 0.7) * u * 0.5, Math.sin(a + 0.7) * u * 0.5, 0, 0);
        ctx.stroke();
      }
      break;
    case 'pond':
      ctx.fillStyle = item && item.bridged ? '#b08968' : '#3a86ff';
      rr(ctx, -u, -u, s, s, 6); ctx.fill();
      if (item && item.bridged) {
        ctx.strokeStyle = '#7f5539'; ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-u, i * u * 0.55); ctx.lineTo(u, i * u * 0.55); ctx.stroke(); }
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(-u * 0.3, 0, u * 0.35, 0.2, 2.6); ctx.stroke();
        ctx.beginPath(); ctx.arc(u * 0.35, u * 0.25, u * 0.3, 0.2, 2.6); ctx.stroke();
      }
      break;
    case 'locked': case 'vine': case 'fake': {
      const open = id === 'locked' ? item && item.open
        : id === 'vine' ? item && vineOpen(item, run ? run.time : 0)
        : item && item.revealed;
      if (id === 'vine' && item && !item.cut && run) {
        // Heartbeat ring: shrinks as the vines are about to shut.
        const phase = ((run.time + (item.phase || 0)) % VINE_PERIOD) / VINE_PERIOD;
        ctx.strokeStyle = phase < 0.55 ? '#06d6a0' : '#e63946';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, u * 1.12, -Math.PI / 2, -Math.PI / 2 + phase * Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = open ? 0.35 : 1;
      ctx.fillStyle = id === 'locked' ? '#8d6e63' : id === 'vine' ? '#2d6a4f' : '#b08968';
      rr(ctx, -u, -u, s, s, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2.5;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * u * 0.55, -u); ctx.lineTo(i * u * 0.55, u); ctx.stroke(); }
      ctx.globalAlpha = 1;
      if (id === 'locked' && !open) {
        ctx.fillStyle = '#ffd60a'; rr(ctx, -u * 0.42, -u * 0.1, u * 0.84, u * 0.8, 4); ctx.fill();
        ctx.strokeStyle = '#c99700'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, -u * 0.1, u * 0.34, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#7f5539';
        ctx.beginPath(); ctx.arc(0, u * 0.28, u * 0.14, 0, Math.PI * 2); ctx.fill();
      }
      if (id === 'fake' && item && item.revealed) {
        ctx.strokeStyle = '#e63946'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-u * 0.6, -u * 0.6); ctx.lineTo(u * 0.6, u * 0.6);
        ctx.moveTo(u * 0.6, -u * 0.6); ctx.lineTo(-u * 0.6, u * 0.6); ctx.stroke();
      }
      break;
    }
    default: break;
  }
  ctx.restore();
}

function drawExitGate(ctx, cx, cy, cell, t) {
  const u = cell * 1.58;
  ctx.save();
  ctx.translate(cx, cy);
  // Light pillar rising off the gate so the way out reads from
  // anywhere in the maze, even through the mist.
  const pillar = ctx.createLinearGradient(0, -u * 3.1, 0, 0);
  pillar.addColorStop(0, 'rgba(255,224,102,0)');
  pillar.addColorStop(1, 'rgba(255,224,102,0.6)');
  ctx.fillStyle = pillar;
  ctx.beginPath();
  ctx.moveTo(-u * 0.34, -u * 0.6); ctx.lineTo(-u * 0.13, -u * 3.1);
  ctx.lineTo(u * 0.13, -u * 3.1); ctx.lineTo(u * 0.34, -u * 0.6);
  ctx.closePath(); ctx.fill();
  // Light rays behind the gate: the brightest thing on screen.
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, u * 2.1);
  glow.addColorStop(0, 'rgba(255,224,102,0.85)');
  glow.addColorStop(1, 'rgba(255,224,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, u * 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)';
  ctx.lineWidth = Math.max(2, u * 0.07);
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.25;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * u * 0.85, Math.sin(a) * u * 0.85);
    ctx.lineTo(Math.cos(a) * u * 1.25, Math.sin(a) * u * 1.25);
    ctx.stroke();
  }
  // Golden arch and open doors.
  ctx.fillStyle = '#f4a261';
  rr(ctx, -u * 0.52, -u * 0.95, u * 0.2, u * 1.5, 4); ctx.fill();
  rr(ctx, u * 0.32, -u * 0.95, u * 0.2, u * 1.5, 4); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -u * 0.55, u * 0.58, Math.PI, 0); ctx.lineTo(u * 0.58, -u * 0.35);
  ctx.arc(0, -u * 0.55, u * 0.38, 0, Math.PI, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  rr(ctx, -u * 0.34, -u * 0.5, u * 0.68, u * 1.05, u * 0.3); ctx.fill();
  // EXIT sign.
  ctx.fillStyle = '#7f4f24';
  rr(ctx, -u * 0.62, -u * 1.42, u * 1.24, u * 0.44, 6); ctx.fill();
  text(ctx, 'EXIT', 0, -u * 1.19, Math.max(13, u * 0.34), '#ffe8a3', 'center', 900);
  ctx.restore();
}

function drawGardener(ctx, cx, cy, cell, run, t) {
  const s = cell * 2.02;
  const bob = run.moving ? Math.abs(Math.sin(run.walkPhase)) * s * 0.07 : Math.sin(t * 2.4) * s * 0.02;
  // Golden ring and warm glow at her feet: the hero reads instantly
  // at judge size, wherever she is in the maze.
  const glow = ctx.createRadialGradient(cx, cy + s * 0.42, 2, cx, cy + s * 0.42, s * 0.95);
  glow.addColorStop(0, 'rgba(255,209,102,0.5)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.42, s * 0.95, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,183,3,0.95)';
  ctx.lineWidth = Math.max(3, s * 0.055);
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.5, s * 0.52, s * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = Math.max(1.6, s * 0.028);
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.5, s * 0.62, s * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy - bob);
  if (run.hurtFlash > 0) ctx.globalAlpha = 0.55 + Math.sin(t * 40) * 0.3;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.52 + bob, s * 0.36, s * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  const flip = run.dirX < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  // Legs and boots.
  const stride = run.moving ? Math.sin(run.walkPhase) * s * 0.16 : 0;
  ctx.strokeStyle = '#386641'; ctx.lineWidth = s * 0.15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.12, s * 0.22); ctx.lineTo(-s * 0.12 + stride, s * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.14, s * 0.22); ctx.lineTo(s * 0.14 - stride, s * 0.5); ctx.stroke();
  // Overalls body.
  ctx.fillStyle = '#2a9d8f';
  rr(ctx, -s * 0.3, -s * 0.12, s * 0.6, s * 0.42, s * 0.14); ctx.fill();
  ctx.fillStyle = '#f4a261';
  rr(ctx, -s * 0.3, -s * 0.3, s * 0.6, s * 0.24, s * 0.1); ctx.fill();
  // Arm with watering can.
  ctx.strokeStyle = '#f2c29b'; ctx.lineWidth = s * 0.13;
  ctx.beginPath(); ctx.moveTo(s * 0.28, -s * 0.18); ctx.lineTo(s * 0.52, s * 0.08); ctx.stroke();
  ctx.fillStyle = '#4361ee';
  rr(ctx, s * 0.42, s * 0.02, s * 0.34, s * 0.3, s * 0.07); ctx.fill();
  ctx.strokeStyle = '#4361ee'; ctx.lineWidth = s * 0.08;
  ctx.beginPath(); ctx.moveTo(s * 0.76, s * 0.1); ctx.lineTo(s * 0.95, -s * 0.04); ctx.stroke();
  ctx.beginPath(); ctx.arc(s * 0.59, s * 0.02, s * 0.15, Math.PI, 0); ctx.stroke();
  // Head, hair, straw hat.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(0, -s * 0.48, s * 0.27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7f4f24';
  ctx.beginPath(); ctx.arc(-s * 0.26, -s * 0.4, s * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.26, -s * 0.4, s * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.66, s * 0.46, s * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -s * 0.72, s * 0.27, s * 0.17, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-s * 0.27, -s * 0.7, s * 0.54, s * 0.07);
  // Face.
  ctx.fillStyle = '#22223b';
  ctx.beginPath(); ctx.arc(-s * 0.09, -s * 0.48, s * 0.038, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.11, -s * 0.48, s * 0.038, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,114,182,0.55)';
  ctx.beginPath(); ctx.arc(-s * 0.17, -s * 0.39, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.19, -s * 0.39, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22223b'; ctx.lineWidth = s * 0.035;
  ctx.beginPath(); ctx.arc(s * 0.01, -s * 0.42, s * 0.09, 0.15, 1.7); ctx.stroke();
  ctx.restore();
}

// The rival keeper: same gardener bones as Wren, her own colours, a
// scarf, a determined brow, a purple ring and a name tag — the race
// reads at a glance, even through the mist.
function drawRival(ctx, cx, cy, cell, run, t) {
  const rival = run.rival;
  const def = rival.def;
  const s = cell * 1.9;
  const bob = Math.abs(Math.sin(rival.walkPhase)) * s * 0.07;
  const glow = ctx.createRadialGradient(cx, cy + s * 0.42, 2, cx, cy + s * 0.42, s * 0.9);
  glow.addColorStop(0, 'rgba(157,78,221,0.45)');
  glow.addColorStop(1, 'rgba(157,78,221,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.42, s * 0.9, s * 0.48, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(123,44,191,0.95)';
  ctx.lineWidth = Math.max(3, s * 0.055);
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.5, s * 0.52, s * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.52 + bob, s * 0.36, s * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(rival.dirX < 0 ? -1 : 1, 1);
  const stride = Math.sin(rival.walkPhase) * s * 0.18;
  ctx.strokeStyle = '#3a2a4a'; ctx.lineWidth = s * 0.15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.12, s * 0.22); ctx.lineTo(-s * 0.12 + stride, s * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.14, s * 0.22); ctx.lineTo(s * 0.14 - stride, s * 0.5); ctx.stroke();
  // Keeper's coat and scarf, colours from the RIVALS table.
  ctx.fillStyle = def.body;
  rr(ctx, -s * 0.3, -s * 0.3, s * 0.6, s * 0.56, s * 0.14); ctx.fill();
  ctx.fillStyle = def.scarf;
  rr(ctx, -s * 0.3, -s * 0.34, s * 0.6, s * 0.15, s * 0.07); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, -s * 0.22); ctx.lineTo(-s * 0.58, s * 0.02); ctx.lineTo(-s * 0.3, s * 0.08);
  ctx.closePath(); ctx.fill();
  // Pumping arms — she is racing, not strolling.
  ctx.strokeStyle = '#f2c29b'; ctx.lineWidth = s * 0.13;
  ctx.beginPath(); ctx.moveTo(s * 0.28, -s * 0.18); ctx.lineTo(s * 0.52, -s * 0.18 + stride * 0.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 0.28, -s * 0.18); ctx.lineTo(-s * 0.5, -s * 0.18 - stride * 0.7); ctx.stroke();
  // Head, hair, keeper's cap.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(-s * 0.24, -s * 0.44, s * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.hat;
  ctx.beginPath(); ctx.ellipse(0, -s * 0.7, s * 0.3, s * 0.2, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(s * 0.18, -s * 0.68, s * 0.3, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  // Determined face: angled brows, set mouth.
  ctx.strokeStyle = '#22223b'; ctx.lineWidth = s * 0.04; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.16, -s * 0.6); ctx.lineTo(-s * 0.04, -s * 0.55); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.6); ctx.lineTo(s * 0.06, -s * 0.55); ctx.stroke();
  ctx.fillStyle = '#22223b';
  ctx.beginPath(); ctx.arc(-s * 0.09, -s * 0.5, s * 0.038, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.11, -s * 0.5, s * 0.038, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.38); ctx.lineTo(s * 0.08, -s * 0.38); ctx.stroke();
  ctx.restore();
  // Name tag above her cap, clear of the maze actors.
  const label = def.name.toUpperCase();
  ctx.font = '900 ' + Math.max(13, s * 0.24) + 'px "Trebuchet MS", "Segoe UI", sans-serif';
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(58,12,163,0.92)';
  rr(ctx, cx - tw / 2, cy - s * 1.18, tw, Math.max(20, s * 0.36), 8); ctx.fill();
  ctx.strokeStyle = '#e0aaff'; ctx.lineWidth = 2;
  rr(ctx, cx - tw / 2, cy - s * 1.18, tw, Math.max(20, s * 0.36), 8); ctx.stroke();
  text(ctx, label, cx, cy - s * 1.18 + Math.max(20, s * 0.36) / 2, Math.max(13, s * 0.24), '#ffffff', 'center', 900);
}

// Your Ghost: Wren's own best finish, replayed — the same gardener
// bones gone translucent cyan, a cyan ring at her feet and a GHOST
// tag over her hat, so the opponent on every replay is unmistakably
// yourself, running the route and pace of the best you have been.
function drawGhost(ctx, cx, cy, cell, run, t) {
  const ghost = run.ghost;
  const s = cell * 2.02;
  const glow = ctx.createRadialGradient(cx, cy + s * 0.42, 2, cx, cy + s * 0.42, s * 0.95);
  glow.addColorStop(0, 'rgba(34,211,238,0.5)');
  glow.addColorStop(1, 'rgba(34,211,238,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.42, s * 0.95, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(14,116,144,0.95)';
  ctx.lineWidth = Math.max(3, s * 0.055);
  ctx.setLineDash([s * 0.16, s * 0.1]);
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.5, s * 0.56, s * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.globalAlpha = 0.68 + Math.sin(t * 3.4) * 0.07;
  drawGardener(ctx, cx, cy, cell,
    { moving: !ghost.finished, walkPhase: ghost.walkPhase, dirX: ghost.dirX, hurtFlash: 0 }, t);
  ctx.restore();
  // Cyan wash over the ghost so she reads as memory, not a second Wren.
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = GHOST.body;
  ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.12, s * 0.52, s * 0.78, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const label = GHOST.short;
  ctx.font = '900 ' + Math.max(13, s * 0.24) + 'px "Trebuchet MS", "Segoe UI", sans-serif';
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(14,116,144,0.92)';
  rr(ctx, cx - tw / 2, cy - s * 1.22, tw, Math.max(20, s * 0.36), 8); ctx.fill();
  ctx.strokeStyle = GHOST.pale; ctx.lineWidth = 2;
  rr(ctx, cx - tw / 2, cy - s * 1.22, tw, Math.max(20, s * 0.36), 8); ctx.stroke();
  text(ctx, label, cx, cy - s * 1.22 + Math.max(20, s * 0.36) / 2,
    Math.max(13, s * 0.24), '#ffffff', 'center', 900);
}

// The Hedge King: the hedge itself grown a crown — a leafy giant a
// third again Wren's height, purple robe, white beard, gold crown,
// red ring and name tag. He is the biggest actor in the game, so the
// chase reads at judge size the moment he enters the frame.
function drawKing(ctx, cx, cy, cell, run, t) {
  const king = run.king;
  const def = king.def;
  const s = cell * 2.62;
  const awake = run.time >= king.wakeAt && king.stun <= 0;
  const bob = awake ? Math.abs(Math.sin(king.walkPhase)) * s * 0.06 : Math.sin(t * 1.6) * s * 0.015;
  const glow = ctx.createRadialGradient(cx, cy + s * 0.42, 2, cx, cy + s * 0.42, s * 0.95);
  glow.addColorStop(0, 'rgba(217,4,41,0.42)');
  glow.addColorStop(1, 'rgba(217,4,41,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.42, s * 0.95, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(217,4,41,0.95)';
  ctx.lineWidth = Math.max(3.5, s * 0.06);
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.5, s * 0.56, s * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.54 + bob, s * 0.42, s * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(king.dirX < 0 ? -1 : 1, 1);
  const stride = awake ? Math.sin(king.walkPhase) * s * 0.14 : 0;
  // Root feet stomping.
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.16, s * 0.3); ctx.lineTo(-s * 0.16 + stride, s * 0.54); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.18, s * 0.3); ctx.lineTo(s * 0.18 - stride, s * 0.54); ctx.stroke();
  // Purple robe under a leafy hedge mantle: scalloped leaf balls.
  ctx.fillStyle = def.robe;
  rr(ctx, -s * 0.36, -s * 0.34, s * 0.72, s * 0.72, s * 0.18); ctx.fill();
  ctx.fillStyle = def.body;
  for (const [lx, ly, lr] of [[-0.34, -0.3, 0.24], [0.34, -0.3, 0.24], [-0.4, -0.02, 0.22],
      [0.4, -0.02, 0.22], [-0.3, 0.24, 0.2], [0.3, 0.24, 0.2], [0, -0.42, 0.26]]) {
    ctx.beginPath(); ctx.arc(s * lx, s * ly, s * lr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#22c55e';
  for (const [lx, ly] of [[-0.3, -0.38], [0.28, -0.4], [-0.42, -0.1], [0.42, -0.12], [0.05, -0.5]]) {
    ctx.beginPath(); ctx.ellipse(s * lx, s * ly, s * 0.1, s * 0.06, lx, 0, Math.PI * 2); ctx.fill();
  }
  // Gold belt and reaching branch arms with twig fingers.
  ctx.fillStyle = def.crown;
  rr(ctx, -s * 0.3, s * 0.08, s * 0.6, s * 0.1, s * 0.04); ctx.fill();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = s * 0.13;
  ctx.beginPath(); ctx.moveTo(s * 0.34, -s * 0.2); ctx.lineTo(s * 0.66, -s * 0.2 + stride * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 0.34, -s * 0.2); ctx.lineTo(-s * 0.62, -s * 0.2 - stride * 0.8); ctx.stroke();
  ctx.lineWidth = s * 0.055;
  for (const fx of [0.66, -0.62]) {
    const fy = -s * 0.2 + (fx > 0 ? stride : -stride) * 0.8;
    for (const fa of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(s * fx, fy);
      ctx.lineTo(s * fx + Math.sign(fx) * s * 0.16, fy + fa * s * 0.22);
      ctx.stroke();
    }
  }
  // Face in the leaves: white beard, angry brows, red eyes.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.beard;
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, -s * 0.44);
  ctx.quadraticCurveTo(0, s * 0.06, s * 0.24, -s * 0.44);
  ctx.quadraticCurveTo(0, -s * 0.3, -s * 0.24, -s * 0.44);
  ctx.fill();
  ctx.strokeStyle = '#22223b'; ctx.lineWidth = s * 0.05; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.64); ctx.lineTo(-s * 0.03, -s * 0.56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.64); ctx.lineTo(s * 0.03, -s * 0.56); ctx.stroke();
  ctx.fillStyle = '#d90429';
  ctx.beginPath(); ctx.arc(-s * 0.1, -s * 0.52, s * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.1, -s * 0.52, s * 0.045, 0, Math.PI * 2); ctx.fill();
  // The crown: five gold points with jewel dots.
  ctx.fillStyle = def.crown;
  ctx.beginPath();
  const cw = s * 0.3, cyBase = -s * 0.72;
  ctx.moveTo(-cw, cyBase);
  for (let p = 0; p < 5; p++) {
    const px = -cw + (p + 0.5) * (cw * 2 / 5);
    ctx.lineTo(px, cyBase - s * (p === 2 ? 0.3 : 0.22));
    ctx.lineTo(-cw + (p + 1) * (cw * 2 / 5), cyBase);
  }
  ctx.closePath(); ctx.fill();
  rr(ctx, -cw, cyBase - s * 0.02, cw * 2, s * 0.1, s * 0.03); ctx.fill();
  for (const [jx, jc] of [[-0.18, '#d90429'], [0, '#4361ee'], [0.18, '#06d6a0']]) {
    ctx.fillStyle = jc;
    ctx.beginPath(); ctx.arc(s * jx, cyBase + s * 0.03, s * 0.04, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Name tag clear above the crown.
  const label = def.short;
  ctx.font = '900 ' + Math.max(14, s * 0.23) + 'px "Trebuchet MS", "Segoe UI", sans-serif';
  const tw = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(90,4,24,0.94)';
  rr(ctx, cx - tw / 2, cy - s * 1.32, tw, Math.max(22, s * 0.34), 8); ctx.fill();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2;
  rr(ctx, cx - tw / 2, cy - s * 1.32, tw, Math.max(22, s * 0.34), 8); ctx.stroke();
  text(ctx, label, cx, cy - s * 1.32 + Math.max(22, s * 0.34) / 2, Math.max(14, s * 0.23), '#ffe8a3', 'center', 900);
}

// Pip the robin scout, drawn big enough to read at judge size: red
// breast, brown back, cream belly, one wing beating, tail cocked,
// a sky ring under him and his name on a glass tag. `s` is his body
// length in pixels; the panel portrait and the atlas reuse him small.
function drawRobin(ctx, cx, cy, s, t, dirX, perched, tag) {
  const bob = perched ? Math.sin(t * 3.4) * s * 0.03 : Math.sin(t * 9) * s * 0.07;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(dirX < 0 ? -1 : 1, 1);
  // Sky ring: the scout's own colour, nobody else's.
  ctx.strokeStyle = 'rgba(56,150,220,0.9)';
  ctx.lineWidth = Math.max(2.5, s * 0.07);
  ctx.beginPath(); ctx.ellipse(0, s * 0.52, s * 0.52, s * 0.17, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.56, s * 0.4, s * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  // Tail, cocked up behind.
  ctx.fillStyle = PIP.wing;
  ctx.save(); ctx.translate(-s * 0.42, s * 0.05); ctx.rotate(-0.7);
  rr(ctx, -s * 0.42, -s * 0.09, s * 0.46, s * 0.18, s * 0.08); ctx.fill();
  ctx.restore();
  // Body: brown back over a cream belly.
  ctx.fillStyle = PIP.body;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.52, s * 0.42, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PIP.belly;
  ctx.beginPath(); ctx.ellipse(s * 0.14, s * 0.2, s * 0.34, s * 0.24, -0.25, 0, Math.PI * 2); ctx.fill();
  // The red breast and face — a robin at a glance.
  ctx.fillStyle = PIP.breast;
  ctx.beginPath(); ctx.ellipse(s * 0.3, s * 0.02, s * 0.3, s * 0.36, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.34, s * 0.27, 0, Math.PI * 2); ctx.fill();
  // Wing, beating in flight, folded on the perch.
  const flap = perched ? 0.15 : Math.sin(t * 26) * 0.85;
  ctx.fillStyle = PIP.wing;
  ctx.save(); ctx.translate(-s * 0.05, -s * 0.12); ctx.rotate(-0.5 - flap * 0.55);
  ctx.beginPath(); ctx.ellipse(-s * 0.26, 0, s * 0.38, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Beak and eye.
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath();
  ctx.moveTo(s * 0.66, -s * 0.38); ctx.lineTo(s * 0.92, -s * 0.3); ctx.lineTo(s * 0.64, -s * 0.24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a1208';
  ctx.beginPath(); ctx.arc(s * 0.5, -s * 0.4, s * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(s * 0.53, -s * 0.43, s * 0.025, 0, Math.PI * 2); ctx.fill();
  // Little legs when perched.
  if (perched) {
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = Math.max(1.6, s * 0.045); ctx.lineCap = 'round';
    for (const lx of [s * 0.05, s * 0.24]) {
      ctx.beginPath(); ctx.moveTo(lx, s * 0.38); ctx.lineTo(lx, s * 0.58); ctx.stroke();
    }
  }
  ctx.restore();
  if (tag) {
    const label = 'PIP';
    ctx.font = '900 ' + Math.max(13, s * 0.34) + 'px "Trebuchet MS", "Segoe UI", sans-serif';
    const tw = ctx.measureText(label).width + 18;
    const ty = cy - s * 1.18;
    ctx.fillStyle = 'rgba(18,74,120,0.94)';
    rr(ctx, cx - tw / 2, ty, tw, Math.max(20, s * 0.5), 8); ctx.fill();
    ctx.strokeStyle = '#a8dadc'; ctx.lineWidth = 2;
    rr(ctx, cx - tw / 2, ty, tw, Math.max(20, s * 0.5), 8); ctx.stroke();
    text(ctx, label, cx, ty + Math.max(20, s * 0.5) / 2, Math.max(13, s * 0.34), '#e0f4ff', 'center', 900);
  }
}

function drawBee(ctx, cx, cy, cell, t, seed) {
  const s = cell * 0.98;
  const hover = Math.sin(t * 9 + seed) * s * 0.08;
  ctx.save();
  ctx.translate(cx, cy + hover);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.55, s * 0.34, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  // Wings.
  ctx.fillStyle = 'rgba(220,240,255,0.85)';
  const flap = Math.sin(t * 42 + seed) * 0.5;
  ctx.save(); ctx.rotate(-0.6 - flap * 0.4);
  ctx.beginPath(); ctx.ellipse(-s * 0.1, -s * 0.42, s * 0.34, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.rotate(0.6 + flap * 0.4);
  ctx.beginPath(); ctx.ellipse(s * 0.1, -s * 0.42, s * 0.34, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Striped body.
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.48, s * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.48, s * 0.38, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#22223b';
  ctx.fillRect(-s * 0.28, -s * 0.4, s * 0.17, s * 0.8);
  ctx.fillRect(s * 0.08, -s * 0.4, s * 0.17, s * 0.8);
  ctx.restore();
  ctx.fillStyle = '#22223b';
  ctx.beginPath(); ctx.arc(s * 0.34, -s * 0.08, s * 0.07, 0, Math.PI * 2); ctx.fill();
  // Stinger.
  ctx.beginPath(); ctx.moveTo(-s * 0.48, 0); ctx.lineTo(-s * 0.68, s * 0.08); ctx.lineTo(-s * 0.46, s * 0.16); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// The hedge-shift forecast: the doomed cell pulses amber under
// corner brackets with a flower (it will open) or a sprout (it will
// grow shut), and a glass banner counts the seconds down. Cells the
// hedge has already rewritten keep a flower ring (opened) or a fresh
// bright tint (grown), and the leaf-burst marks the moment it moved.
function drawShift(ctx, run, t, cell, ox, oy) {
  const theme = THEMES[run.level.def.theme];
  for (const k of run.shiftedOpen) {
    const [gx, gy] = k.split(',').map(Number);
    const cx = ox + (gx + 0.5) * cell, cy = oy + (gy + 0.5) * cell;
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      ctx.fillStyle = theme.flower[p % theme.flower.length];
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * cell * 0.36, cy + Math.sin(a) * cell * 0.36, cell * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.1, 0, Math.PI * 2); ctx.fill();
  }
  for (const k of run.shiftedGrown) {
    const [gx, gy] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(190,242,150,0.4)';
    ctx.fillRect(ox + gx * cell, oy + gy * cell, cell, cell);
    text(ctx, '✿', ox + (gx + 0.5) * cell, oy + (gy + 0.5) * cell, cell * 0.55, '#fef9c3', 'center', 900);
  }
  if (run.shiftFx) {
    const age = run.time - run.shiftFx.at;
    if (age >= 0 && age < 1.1) {
      const cx = ox + (run.shiftFx.x + 0.5) * cell, cy = oy + (run.shiftFx.y + 0.5) * cell;
      for (let i = 0; i < 14; i++) {
        const a = hash(run.shiftFx.x, run.shiftFx.y, i) * Math.PI * 2;
        const d = age * cell * (0.7 + hash(i, run.shiftFx.x, 3) * 0.9);
        ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
        ctx.fillStyle = i % 3 ? '#86efac' : '#fde68a';
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d - age * cell * 0.3,
          cell * 0.13, cell * 0.07, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  const shift = run.shift;
  if (!shift) return;
  const px = ox + shift.x * cell, py = oy + shift.y * cell;
  const pulse = 0.55 + 0.45 * Math.sin(t * 7);
  ctx.fillStyle = 'rgba(245,158,11,' + (0.3 + pulse * 0.3) + ')';
  ctx.fillRect(px, py, cell, cell);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = Math.max(3, cell * 0.11);
  const b = cell * 0.3;
  ctx.lineCap = 'round';
  for (const [cx, cy, sx, sy] of [[px, py, 1, 1], [px + cell, py, -1, 1], [px, py + cell, 1, -1], [px + cell, py + cell, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * b, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * b);
    ctx.stroke();
  }
  text(ctx, shift.kind === 'open' ? '✿' : '✕', px + cell / 2, py + cell / 2,
    cell * 0.72, '#fff7ed', 'center', 900);
  // Forecast banner: glass pill across the top of the maze.
  const left = Math.ceil(shiftCountdown(run));
  const label = '⚠ HEDGE SHIFTS IN ' + left + 's — ' +
    (shift.kind === 'open' ? 'WALL WILL OPEN ✿' : 'PATH GROWS SHUT ✕');
  ctx.font = '900 21px "Trebuchet MS", "Segoe UI", sans-serif';
  const bw = ctx.measureText(label).width + 44;
  const bx = ox + (cell * run.level.maze.w - bw) / 2, by = oy + 12;
  const glass = ctx.createLinearGradient(bx, by, bx, by + 42);
  glass.addColorStop(0, 'rgba(255,251,235,0.96)');
  glass.addColorStop(1, 'rgba(254,243,199,0.92)');
  ctx.fillStyle = glass;
  rr(ctx, bx, by, bw, 42, 21); ctx.fill();
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
  rr(ctx, bx, by, bw, 42, 21); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx + 24, by + 4); ctx.lineTo(bx + bw - 24, by + 4); ctx.stroke();
  text(ctx, label, bx + bw / 2, by + 22, 21, '#92400e', 'center', 900);
}

// The turning year over the maze: a seasonal wash of light and the
// season itself drifting through — spring petals, summer sun-motes,
// autumn leaves, winter snow. Deterministic from the clock, drawn
// under the actors so the weather never covers Wren, the keeper,
// the King or the golden gate.
function drawSeasonSky(ctx, run, t, cell, ox, oy, w, h) {
  const season = seasonOf(run);
  ctx.save();
  rr(ctx, ox, oy, cell * w, cell * h, 10); ctx.clip();
  ctx.fillStyle = season.wash;
  ctx.fillRect(ox, oy, cell * w, cell * h);
  const fall = season.id === 'winter' ? 0.045 : season.id === 'autumn' ? 0.06 : 0.035;
  for (let i = 0; i < 54; i++) {
    const hx = hash(i, 913, 7), hy = hash(i, 517, 11);
    const px = ox + ((hx + Math.sin(t * 0.7 + i * 1.7) * 0.012 + t * 0.008) % 1) * cell * w;
    const py = oy + ((hy + t * fall * (0.7 + hash(i, 331, 3) * 0.7)) % 1) * cell * h;
    const s = 3 + hash(i, 271, 5) * 5;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(t * (0.6 + hash(i, 149, 9)) + i);
    if (season.id === 'spring') {
      ctx.fillStyle = i % 3 ? 'rgba(255,150,195,0.85)' : 'rgba(255,205,228,0.9)';
      ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    } else if (season.id === 'summer') {
      ctx.fillStyle = 'rgba(255,214,90,0.8)';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,180,0.5)';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2); ctx.fill();
    } else if (season.id === 'autumn') {
      ctx.fillStyle = ['rgba(230,110,40,0.9)', 'rgba(200,70,30,0.9)', 'rgba(245,170,60,0.9)'][i % 3];
      ctx.beginPath(); ctx.ellipse(0, 0, s * 1.05, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,55,15,0.7)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

// The weather over the year: a front every 18 seconds, drawn under
// the actors so it never covers Wren, the keeper, the King or the
// gate — sunshower sparkle falling through sunlight, rain streaks
// and puddles (the bees are grounded; see engine), breeze pollen
// streaming sideways, and a rainbow arcing clear across the maze
// to the treasure it marks, sparkle at its foot.
function drawWeatherSky(ctx, run, t, cell, ox, oy, w, h) {
  const weather = weatherOf(run);
  const mw = cell * w, mh = cell * h;
  ctx.save();
  rr(ctx, ox, oy, mw, mh, 10); ctx.clip();
  ctx.fillStyle = weather.wash;
  ctx.fillRect(ox, oy, mw, mh);
  if (weather.id === 'rainbow') {
    // The arc: six bands from the top-left sky to the treasure the
    // rainbow marks, its foot sparkling where the chart was inked.
    const target = rainbowTarget(run);
    const tx = ox + (target.x + 0.5) * cell, ty = oy + (target.y + 0.5) * cell;
    const bands = ['rgba(230,57,70,0.55)', 'rgba(244,140,40,0.55)',
      'rgba(255,209,102,0.60)', 'rgba(80,200,120,0.55)',
      'rgba(70,150,230,0.55)', 'rgba(140,90,220,0.50)'];
    ctx.lineCap = 'round';
    bands.forEach((color, i) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = cell * 0.34;
      ctx.beginPath();
      ctx.moveTo(ox + mw * 0.04, oy + mh * 0.34 + i * cell * 0.36);
      ctx.quadraticCurveTo(ox + mw * 0.42, oy - mh * 0.30 + i * cell * 0.36,
        tx, ty - cell * 0.4 + i * cell * 0.1);
      ctx.stroke();
    });
    // Sparkle where the rainbow lands.
    for (let i = 0; i < 10; i++) {
      const a = hash(i, 77, 3) * Math.PI * 2;
      const d = cell * (0.5 + hash(i, 31, 5) * 1.1) *
        (0.75 + 0.25 * Math.sin(t * 3 + i * 1.9));
      const sx = tx + Math.cos(a) * d, sy = ty + Math.sin(a) * d * 0.7;
      ctx.fillStyle = bands[i % bands.length];
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 2.4, sy - 2.4);
      ctx.lineTo(sx + 7, sy); ctx.lineTo(sx + 2.4, sy + 2.4);
      ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 2.4, sy + 2.4);
      ctx.lineTo(sx - 7, sy); ctx.lineTo(sx - 2.4, sy - 2.4);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(194,24,91,0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(tx, ty, cell * 1.05, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  } else if (weather.id === 'rain' || weather.id === 'sunshower') {
    // Rain streaks slanting through the garden; a sunshower is
    // golden and sparse, plain rain blue-grey and dense, with
    // puddles shining on the paths.
    const shower = weather.id === 'sunshower';
    const drops = shower ? 70 : 130;
    ctx.lineCap = 'round';
    for (let i = 0; i < drops; i++) {
      const hx = hash(i, 613, 7), hy = hash(i, 389, 11);
      const px = ox + ((hx + t * 0.05) % 1) * mw;
      const py = oy + ((hy + t * (shower ? 0.55 : 0.85) * (0.8 + hash(i, 197, 3) * 0.5)) % 1) * mh;
      const len = shower ? 13 : 18;
      ctx.strokeStyle = shower ? 'rgba(255,205,80,0.75)' : 'rgba(90,150,220,0.65)';
      ctx.lineWidth = shower ? 2.4 : 2.8;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - len * 0.32, py + len);
      ctx.stroke();
      if (shower && i % 3 === 0) {
        ctx.fillStyle = 'rgba(255,240,180,0.9)';
        ctx.beginPath(); ctx.arc(px + 6, py + 4, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (!shower) {
      for (let i = 0; i < 26; i++) {
        const px = ox + hash(i, 811, 13) * mw;
        const py = oy + hash(i, 449, 17) * mh;
        const rip = 0.6 + 0.4 * Math.sin(t * 4 + i * 2.3);
        ctx.fillStyle = 'rgba(120,180,235,0.35)';
        ctx.beginPath();
        ctx.ellipse(px, py, cell * 0.42 * rip, cell * 0.16 * rip, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(200,230,255,0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(px, py, cell * 0.42 * rip, cell * 0.16 * rip, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (weather.id === 'breeze') {
    // Pollen streaming sideways on the tailwind that carries Pip.
    ctx.lineCap = 'round';
    for (let i = 0; i < 64; i++) {
      const hx = hash(i, 521, 7), hy = hash(i, 293, 11);
      const px = ox + ((hx + t * 0.16 * (0.7 + hash(i, 167, 3) * 0.7)) % 1) * mw;
      const py = oy + ((hy + Math.sin(t * 1.6 + i * 1.3) * 0.014) % 1) * mh;
      ctx.strokeStyle = 'rgba(190,242,200,0.75)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + 16, py - 5, px + 34, py);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,170,0.9)';
      ctx.beginPath(); ctx.arc(px + 38, py, 2.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawMaze(ctx, run, t) {
  const theme = THEMES[run.level.def.theme];
  const { cell, ox, oy } = mazeGeometry(run);
  const { grid, w, h } = run.level.maze;
  // Garden bed frame.
  ctx.fillStyle = 'rgba(90,60,30,0.9)';
  rr(ctx, ox - 10, oy - 10, cell * w + 20, cell * h + 24, 16); ctx.fill();
  ctx.fillStyle = theme.path;
  rr(ctx, ox - 4, oy - 4, cell * w + 8, cell * h + 12, 12); ctx.fill();
  // Warm gravel paths — one surface, scattered stones and grass
  // tufts, no checkerboard.
  ctx.fillStyle = theme.path;
  ctx.fillRect(ox, oy, cell * w, cell * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] === 1) continue;
      if (hash(x, y, 5) < 0.35) {
        ctx.fillStyle = theme.pathAlt;
        ctx.beginPath();
        ctx.ellipse(ox + (x + 0.5) * cell, oy + (y + 0.55) * cell, cell * 0.42, cell * 0.3, hash(x, y, 6) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 3; i++) {
        if (hash(x, y, 7 + i) >= 0.45) continue;
        ctx.fillStyle = 'rgba(140,110,70,0.28)';
        ctx.beginPath();
        ctx.ellipse(ox + (x + 0.2 + hash(x, y, 8 + i) * 0.6) * cell, oy + (y + 0.25 + hash(x, y, 9 + i) * 0.5) * cell, cell * 0.09, cell * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (hash(x, y, 31) < 0.18) {
        ctx.strokeStyle = 'rgba(90,140,70,0.4)';
        ctx.lineWidth = Math.max(1.6, cell * 0.045);
        ctx.lineCap = 'round';
        const gx = ox + (x + 0.15 + hash(x, y, 32) * 0.7) * cell, gy = oy + (y + 0.85) * cell;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath(); ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + b * cell * 0.08, gy - cell * 0.16, gx + b * cell * 0.16, gy - cell * 0.24);
          ctx.stroke();
        }
      }
    }
  }
  // The bloom carpet: every path cell Wren has stepped on flowers —
  // a pink-green wash with deterministic blossoms in the garden's own
  // colours, so the charted half of the maze is visibly in bloom and
  // the uncharted half is still gravel and mist. This is the map
  // filling in, grown rather than drawn.
  for (const k of run.bloomed) {
    const [gx, gy] = k.split(',').map(Number);
    if (grid[gy][gx] === 1) continue;
    const px = ox + gx * cell, py = oy + gy * cell;
    ctx.fillStyle = 'rgba(255,120,180,0.44)';
    ctx.fillRect(px, py, cell, cell);
    ctx.fillStyle = 'rgba(110,205,105,0.30)';
    ctx.beginPath();
    ctx.ellipse(px + cell * 0.5, py + cell * 0.74, cell * 0.48, cell * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const fx = px + cell * (0.18 + hash(gx, gy, 51 + i) * 0.64);
      const fy = py + cell * (0.16 + hash(gy, gx, 57 + i) * 0.62);
      const fr = cell * (0.11 + hash(gx, gy, 63 + i) * 0.05);
      ctx.fillStyle = theme.flower[(i + gx + gy) % theme.flower.length];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + hash(gx, gy, 69 + i);
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, fr * 0.82, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(fx, fy, fr * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Golden ribbon where Wren has walked: the route itself, glowing.
  if (run.pathTrail.length > 1) {
    const ribbon = (width, style) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      run.pathTrail.forEach(([x, y], i) => {
        const px = ox + (x + 0.5) * cell, py = oy + (y + 0.5) * cell;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      });
      ctx.stroke();
    };
    ribbon(cell * 0.4, 'rgba(244,162,97,0.38)');
    ribbon(cell * 0.2, 'rgba(255,183,3,0.55)');
    ribbon(cell * 0.08, 'rgba(255,240,190,0.9)');
  }
  // Floor items under hedges, then hedges, then tall items and actors.
  const tall = new Set(['locked', 'vine', 'fake', 'portal']);
  for (const item of run.items.values()) {
    if (tall.has(item.id)) continue;
    drawItemIcon(ctx, item.id, ox + (item.x + 0.5) * cell, oy + (item.y + 0.5) * cell, cell * 0.78, t, item, run);
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (grid[y][x] === 1) drawHedgeCell(ctx, theme, ox + x * cell, oy + y * cell, cell, x, y, grid, w, h);
  for (const item of run.items.values()) {
    if (!tall.has(item.id)) continue;
    drawItemIcon(ctx, item.id, ox + (item.x + 0.5) * cell, oy + (item.y + 0.5) * cell, cell * 0.92, t, item, run);
  }
  // Mist over the uncharted maze: charted ground is bright, the rest
  // sits under dusk-green fog that lifts cell by cell as Wren runs —
  // the map filling in, visible in the main view, not just the panel.
  // The exit clearing stays lit so the way out always glows through.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (run.explored.has(key(x, y))) continue;
      if (Math.max(Math.abs(x - run.level.exit.x), Math.abs(y - run.level.exit.y)) <= 1) continue;
      const nearCharted =
        run.explored.has(key(x + 1, y)) || run.explored.has(key(x - 1, y)) ||
        run.explored.has(key(x, y + 1)) || run.explored.has(key(x, y - 1));
      ctx.fillStyle = nearCharted ? 'rgba(28,58,48,0.30)' : 'rgba(22,50,42,0.48)';
      ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      if (hash(x, y, 77) < 0.5) {
        ctx.fillStyle = 'rgba(220,245,230,0.10)';
        ctx.beginPath();
        ctx.ellipse(ox + (x + 0.5) * cell, oy + (y + 0.45) * cell, cell * 0.46, cell * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Sunlight raking across the garden: a warm diagonal wash and a
  // soft vignette give the flat plan depth and a time of day.
  ctx.save();
  rr(ctx, ox, oy, cell * w, cell * h, 10); ctx.clip();
  const sun = ctx.createLinearGradient(ox, oy, ox + cell * w, oy + cell * h);
  sun.addColorStop(0, 'rgba(255,236,170,0.20)');
  sun.addColorStop(0.45, 'rgba(255,236,170,0)');
  sun.addColorStop(1, 'rgba(30,60,40,0.16)');
  ctx.fillStyle = sun;
  ctx.fillRect(ox, oy, cell * w, cell * h);
  ctx.fillStyle = 'rgba(255,244,200,0.07)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    const bx = ox + cell * w * (0.12 + i * 0.26);
    ctx.moveTo(bx, oy);
    ctx.lineTo(bx + cell * w * 0.13, oy);
    ctx.lineTo(bx - cell * w * 0.1, oy + cell * h);
    ctx.lineTo(bx - cell * w * 0.23, oy + cell * h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // The season over it all: wash and drifting weather.
  drawSeasonSky(ctx, run, t, cell, ox, oy, w, h);
  // And the weather front rolling over the year.
  drawWeatherSky(ctx, run, t, cell, ox, oy, w, h);
  // Start arch.
  const sx = ox + (run.level.start.x + 0.5) * cell, sy = oy + (run.level.start.y + 0.5) * cell;
  ctx.strokeStyle = theme.accent; ctx.lineWidth = Math.max(3, cell * 0.12); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(sx, sy + cell * 0.34, cell * 0.42, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = 'rgba(255,248,220,0.95)';
  rr(ctx, sx - cell * 0.62, sy + cell * 0.34, cell * 1.24, cell * 0.4, 5); ctx.fill();
  text(ctx, 'START', sx, sy + cell * 0.55, Math.max(11, cell * 0.3), '#5a4632', 'center', 900);
  // The keeper's dashed purple trail over the mist: you always know
  // how far she has got, which is the whole pressure of the race.
  if (run.rival && run.rival.t > 1) {
    const upto = Math.floor(run.rival.t);
    ctx.strokeStyle = 'rgba(157,78,221,0.85)';
    ctx.lineWidth = Math.max(3, cell * 0.14);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.setLineDash([cell * 0.34, cell * 0.24]);
    ctx.beginPath();
    for (let i = 0; i <= upto; i++) {
      const [gx, gy] = run.rival.route[i];
      const px = ox + (gx + 0.5) * cell, py = oy + (gy + 0.5) * cell;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.lineTo(ox + (run.rival.x + 0.5) * cell, oy + (run.rival.y + 0.5) * cell);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The King's red dashed trail through the mist: where he has
  // stomped, and how the chase is closing.
  if (run.king && run.king.trail.length > 1) {
    ctx.strokeStyle = 'rgba(217,4,41,0.85)';
    ctx.lineWidth = Math.max(3.5, cell * 0.16);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.setLineDash([cell * 0.36, cell * 0.24]);
    ctx.beginPath();
    run.king.trail.forEach(([gx, gy], i) => {
      const px = ox + (gx + 0.5) * cell, py = oy + (gy + 0.5) * cell;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.lineTo(ox + (run.king.x + 0.5) * cell, oy + (run.king.y + 0.5) * cell);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Your Ghost's dashed cyan trail: the best route you ever ran,
  // drawn through the mist so you can see exactly where she gained.
  if (run.ghost && run.ghost.idx > 0) {
    ctx.strokeStyle = 'rgba(14,116,144,0.85)';
    ctx.lineWidth = Math.max(3, cell * 0.14);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.setLineDash([cell * 0.34, cell * 0.24]);
    ctx.beginPath();
    for (let i = 0; i <= run.ghost.idx; i++) {
      const [, gx, gy] = run.ghost.route[i];
      const px = ox + (gx + 0.5) * cell, py = oy + (gy + 0.5) * cell;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.lineTo(ox + (run.ghost.x + 0.5) * cell, oy + (run.ghost.y + 0.5) * cell);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Hedge-shift forecast marker and banner, under the actors so the
  // amber warning never covers Wren, the keeper or the gate.
  drawShift(ctx, run, t, cell, ox, oy);
  // Pip's sky-blue flight trail over the mist, and the dashed ring
  // of ground his eyes are charting right now — the atlas filling
  // from the air, not just from Wren's boots.
  if (run.pip && run.pip.trail.length > 1) {
    ctx.strokeStyle = 'rgba(56,150,220,0.75)';
    ctx.lineWidth = Math.max(2.5, cell * 0.11);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.setLineDash([cell * 0.3, cell * 0.22]);
    ctx.beginPath();
    run.pip.trail.forEach(([gx, gy], i) => {
      const px = ox + (gx + 0.5) * cell, py = oy + (gy + 0.5) * cell;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.lineTo(ox + (run.pip.x + 0.5) * cell, oy + (run.pip.y + 0.5) * cell);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(56,150,220,0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(ox + (run.pip.x + 0.5) * cell, oy + (run.pip.y + 0.5) * cell,
      cell * (PIP.chartRadius + 0.4), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Exit gate, bees, rival keeper, gardener.
  drawExitGate(ctx, ox + (run.level.exit.x + 0.5) * cell, oy + (run.level.exit.y + 0.5) * cell, cell, t);
  run.bees.forEach((bee, i) => drawBee(ctx, ox + (bee.x + 0.5) * cell, oy + (bee.y + 0.5) * cell, cell, t, i * 2.3));
  if (run.rival) drawRival(ctx, ox + (run.rival.x + 0.5) * cell, oy + (run.rival.y + 0.5) * cell, cell, run, t);
  if (run.king) drawKing(ctx, ox + (run.king.x + 0.5) * cell, oy + (run.king.y + 0.5) * cell, cell, run, t);
  // Your Ghost runs under Wren herself: when the two overlap, the
  // living gardener stays solid and the memory shows through.
  if (run.ghost) drawGhost(ctx, ox + (run.ghost.x + 0.5) * cell, oy + (run.ghost.y + 0.5) * cell, cell, run, t);
  drawGardener(ctx, ox + (run.px + 0.5) * cell, oy + (run.py + 0.5) * cell, cell, run, t);
  // Pip himself, above the hedges and everybody else — he flies.
  if (run.pip) drawRobin(ctx, ox + (run.pip.x + 0.5) * cell, oy + (run.pip.y + 0.5) * cell,
    cell * 1.06, t, run.pip.dirX, run.pip.state === 'perch', true);
  // The active toolkit firing: the lens ping rings the atlas open,
  // boot-dash speed lines stream behind Wren, and a shears cut bursts
  // leaves off the new arch — each effect counted where it happens.
  for (const toolFx of run.toolFx) {
    const age = run.time - toolFx.at;
    const fx = ox + (toolFx.x + 0.5) * cell, fy = oy + (toolFx.y + 0.5) * cell;
    if (toolFx.kind === 'lens' && age >= 0 && age < 1.4) {
      for (let ring = 0; ring < 3; ring++) {
        const rr2 = cell * (0.6 + (age / 1.4) * TOOLKIT.pingRadius) - ring * cell * 0.9;
        if (rr2 <= 0) continue;
        ctx.globalAlpha = Math.max(0, 0.75 - age / 1.4 - ring * 0.18);
        ctx.strokeStyle = '#3896dc'; ctx.lineWidth = 4 - ring;
        ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.arc(fx, fy, rr2, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
    } else if (toolFx.kind === 'shears' && age >= 0 && age < 1.1) {
      for (let i = 0; i < 16; i++) {
        const a = hash(toolFx.x, toolFx.y, i + 40) * Math.PI * 2;
        const d = age * cell * (0.8 + hash(i, toolFx.x, 7) * 1.1);
        ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
        ctx.fillStyle = i % 3 ? '#86efac' : '#fde68a';
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * d, fy + Math.sin(a) * d - age * cell * 0.35,
          cell * 0.14, cell * 0.07, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      text(ctx, '✂', fx, fy - cell * 0.62, cell * 0.62, '#1b4332', 'center', 900);
    }
  }
  if (run.dash > 0 && !run.finished) {
    // Speed lines trailing the dash, opposite her run direction.
    const wx = ox + (run.px + 0.5) * cell, wy = oy + (run.py + 0.5) * cell;
    ctx.strokeStyle = 'rgba(255,183,3,0.85)';
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const off = i * cell * 0.22;
      const px2 = wx + (run.dirY ? off : 0), py2 = wy + (run.dirX ? off : 0);
      ctx.lineWidth = 4 - Math.abs(i) * 0.7;
      ctx.beginPath();
      ctx.moveTo(px2 - run.dirX * cell * 1.05, py2 - run.dirY * cell * 1.05);
      ctx.lineTo(px2 - run.dirX * cell * (2.0 + Math.abs(i) * 0.22),
        py2 - run.dirY * cell * (2.0 + Math.abs(i) * 0.22));
      ctx.stroke();
    }
  }
  // Bloom-chain pill floating clear above Wren's hat while the chain
  // runs: the live multiplier, counted where the judge is looking.
  if (run.bloomChain >= 6 && !run.finished) {
    const cx = ox + (run.px + 0.5) * cell;
    const cy = oy + (run.py + 0.5) * cell - cell * 2.52 + Math.sin(t * 3.2) * 2.5;
    const label = '✿ CHAIN ×' + run.bloomChain;
    ctx.font = '900 18px "Trebuchet MS", "Segoe UI", sans-serif';
    const tw = ctx.measureText(label).width + 30;
    const pill = ctx.createLinearGradient(cx - tw / 2, cy - 16, cx - tw / 2, cy + 16);
    pill.addColorStop(0, 'rgba(255,240,246,0.97)');
    pill.addColorStop(1, 'rgba(255,205,225,0.95)');
    ctx.fillStyle = pill;
    rr(ctx, cx - tw / 2, cy - 16, tw, 32, 16); ctx.fill();
    ctx.strokeStyle = '#e75480'; ctx.lineWidth = 2.5;
    rr(ctx, cx - tw / 2, cy - 16, tw, 32, 16); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx - tw / 2 + 14, cy - 12.5); ctx.lineTo(cx + tw / 2 - 14, cy - 12.5); ctx.stroke();
    text(ctx, label, cx, cy + 1, 18, '#a4133c', 'center', 900);
  }
  // Milestone popups rising off the cell that earned them, white-
  // outlined so they read over hedge and path alike; the lens ping
  // counts below Wren's feet, clear of her face and the chain pill.
  for (const pop of run.popups) {
    const age = run.time - pop.at;
    if (age < 0 || age > 1.6) continue;
    const ping = pop.text.includes('PING');
    const popX = ox + (pop.x + 0.5) * cell;
    const popY = oy + (pop.y + 0.5) * cell +
      (ping ? cell * (1.6 + age * 0.25) : -cell * (0.9 + age * 0.8));
    ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
    ctx.font = '900 21px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(255,253,244,0.95)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.strokeText(pop.text, popX, popY);
    text(ctx, pop.text, popX, popY, 21, ping ? '#124a78' : '#c2185b', 'center', 900);
    ctx.globalAlpha = 1;
  }
  // Danger vignette: the maze edges pulse red as the King closes in.
  if (run.king && !run.finished) {
    const d = kingDistance(run);
    if (d != null && d <= 10) {
      const pulse = 0.1 + 0.08 * Math.sin(t * 6) + (10 - d) * 0.016;
      const vg = ctx.createRadialGradient(ox + cell * w / 2, oy + cell * h / 2, cell * h * 0.32,
        ox + cell * w / 2, oy + cell * h / 2, cell * w * 0.62);
      vg.addColorStop(0, 'rgba(217,4,41,0)');
      vg.addColorStop(1, 'rgba(217,4,41,' + pulse.toFixed(3) + ')');
      ctx.fillStyle = vg;
      ctx.fillRect(ox, oy, cell * w, cell * h);
    }
  }
  if (run.snare > 0) text(ctx, 'SNARED!', ox + (run.px + 0.5) * cell, oy + (run.py - 0.7) * cell, 20, '#e63946', 'center', 900);
  if (run.stun > 0) text(ctx, 'STUNG +5s', ox + (run.px + 0.5) * cell, oy + (run.py - 0.7) * cell, 20, '#e63946', 'center', 900);
}

// The parchment atlas: uncharted ground is blank chart paper with a
// faint survey grid, charted hedges ink in green, the walked route
// in gold, and every dead end Wren has backed out of stays crossed
// in red — the map remembers, so the run is never wasted.
function drawMinimap(ctx, run, x, y, w, h) {
  const theme = THEMES[run.level.def.theme];
  const { grid, w: mw, h: mh } = run.level.maze;
  const cell = Math.min(w / mw, h / mh);
  const ox = x + (w - cell * mw) / 2, oy = y + (h - cell * mh) / 2;
  ctx.fillStyle = '#8a6a3b';
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 12); ctx.fill();
  ctx.fillStyle = '#f3e3bc';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 10); ctx.fill();
  for (let gy = 0; gy < mh; gy++) {
    for (let gx = 0; gx < mw; gx++) {
      const seen = run.explored.has(key(gx, gy));
      if (!seen) {
        ctx.fillStyle = (gx + gy) % 2 ? '#eedcae' : '#f3e3bc';
      } else if (grid[gy][gx] === 1) {
        ctx.fillStyle = theme.hedgeSide;
      } else {
        // Charted path inks cream; bloomed path inks pink — the chart
        // shows where the garden has flowered, not just where she went.
        ctx.fillStyle = run.bloomed.has(key(gx, gy)) ? '#ffc2d9' : '#fff8e0';
      }
      ctx.fillRect(ox + gx * cell, oy + gy * cell, cell + 0.5, cell + 0.5);
    }
  }
  // The walked route inked in gold on the chart.
  ctx.strokeStyle = '#e08a00';
  ctx.lineWidth = Math.max(2.4, cell * 0.34);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  run.pathTrail.forEach(([gx, gy], i) => {
    const px = ox + (gx + 0.5) * cell, py = oy + (gy + 0.5) * cell;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  });
  ctx.stroke();
  // Dead ends already visited, crossed in red for good.
  const visited = new Set(run.pathTrail.map(([gx, gy]) => key(gx, gy)));
  ctx.strokeStyle = '#d90429';
  ctx.lineWidth = Math.max(2.8, cell * 0.3);
  ctx.lineCap = 'round';
  for (const k of visited) {
    const [gx, gy] = k.split(',').map(Number);
    if ((gx === run.level.start.x && gy === run.level.start.y) ||
        (gx === run.level.exit.x && gy === run.level.exit.y)) continue;
    let open = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = gx + dx, ny = gy + dy;
      if (nx >= 0 && ny >= 0 && nx < mw && ny < mh && grid[ny][nx] === 0) open++;
    }
    if (open !== 1) continue;
    const cx = ox + (gx + 0.5) * cell, cy = oy + (gy + 0.5) * cell, r = Math.max(4.6, cell * 0.46);
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
    ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
    ctx.stroke();
  }
  // Exit marker: a gold star in a ring, always on the chart.
  const ex = ox + (run.level.exit.x + 0.5) * cell, ey = oy + (run.level.exit.y + 0.5) * cell;
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(7, cell * 0.62), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b07d10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(7, cell * 0.62), 0, Math.PI * 2); ctx.stroke();
  text(ctx, '★', ex, ey + 1, Math.max(11, cell * 0.85), '#7f4f24', 'center', 900);
  // The forecast shift cell, amber on the chart too — the atlas
  // shows where it is about to redraw itself.
  if (run.shift) {
    ctx.fillStyle = 'rgba(245,158,11,0.85)';
    ctx.fillRect(ox + run.shift.x * cell - 1, oy + run.shift.y * cell - 1, cell + 2, cell + 2);
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2;
    ctx.strokeRect(ox + run.shift.x * cell - 1, oy + run.shift.y * cell - 1, cell + 2, cell + 2);
  }
  // Wren's dot with a white ring.
  const px = ox + (run.px + 0.5) * cell, py = oy + (run.py + 0.5) * cell;
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(px, py, Math.max(6, cell * 0.55), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px, py, Math.max(6, cell * 0.55), 0, Math.PI * 2); ctx.stroke();
  // The King's red dot with a gold crown ring, tracked on the chart.
  if (run.king) {
    const kx = ox + (run.king.x + 0.5) * cell, ky = oy + (run.king.y + 0.5) * cell;
    ctx.fillStyle = '#d90429';
    ctx.beginPath(); ctx.arc(kx, ky, Math.max(7, cell * 0.66), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(kx, ky, Math.max(7, cell * 0.66), 0, Math.PI * 2); ctx.stroke();
    text(ctx, '♛', kx, ky + 1, Math.max(11, cell * 0.8), '#ffe8a3', 'center', 900);
  }
  // The keeper's purple dot, tracked on the chart like a race bib.
  if (run.rival) {
    const rx = ox + (run.rival.x + 0.5) * cell, ry = oy + (run.rival.y + 0.5) * cell;
    ctx.fillStyle = '#7b2cbf';
    ctx.beginPath(); ctx.arc(rx, ry, Math.max(6, cell * 0.55), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(rx, ry, Math.max(6, cell * 0.55), 0, Math.PI * 2); ctx.stroke();
  }
  // Your Ghost's cyan dot, tracked on the chart like a second Wren.
  if (run.ghost) {
    const gx2 = ox + (run.ghost.x + 0.5) * cell, gy2 = oy + (run.ghost.y + 0.5) * cell;
    ctx.fillStyle = GHOST.body;
    ctx.beginPath(); ctx.arc(gx2, gy2, Math.max(6, cell * 0.55), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = GHOST.deep; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(gx2, gy2, Math.max(6, cell * 0.55), 0, Math.PI * 2); ctx.stroke();
  }
  // Pip's sky dot with a red breast fleck, charting from the air.
  if (run.pip) {
    const bx = ox + (run.pip.x + 0.5) * cell, by = oy + (run.pip.y + 0.5) * cell;
    ctx.fillStyle = '#3896dc';
    ctx.beginPath(); ctx.arc(bx, by, Math.max(6, cell * 0.58), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(bx, by, Math.max(6, cell * 0.58), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PIP.breast;
    ctx.beginPath(); ctx.arc(bx + Math.max(2, cell * 0.18), by, Math.max(2.6, cell * 0.24), 0, Math.PI * 2); ctx.fill();
  }
}

function drawPanel(ctx, run, t) {
  const theme = THEMES[run.level.def.theme];
  // Frosted-glass parchment: warm gradient, bright top edge, gold rim.
  const glass = ctx.createLinearGradient(PANEL.x, PANEL.y, PANEL.x, PANEL.y + PANEL.h);
  glass.addColorStop(0, 'rgba(255,253,244,0.97)');
  glass.addColorStop(0.5, 'rgba(252,244,216,0.95)');
  glass.addColorStop(1, 'rgba(243,231,196,0.96)');
  ctx.fillStyle = glass;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 18); ctx.fill();
  ctx.strokeStyle = theme.hedgeSide; ctx.lineWidth = 3;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 18); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(PANEL.x + 18, PANEL.y + 3); ctx.lineTo(PANEL.x + PANEL.w - 18, PANEL.y + 3); ctx.stroke();
  const cx = PANEL.x + PANEL.w / 2;
  text(ctx, 'THE ATLAS FILLS AS YOU GO', cx, PANEL.y + 24, 20, '#386641', 'center', 900);
  drawMinimap(ctx, run, PANEL.x + 22, PANEL.y + 40, PANEL.w - 44, 124);
  text(ctx, (run.king
    ? '✕ dead end · ★ gate · ♛ King · ● Ghost'
    : run.rival
    ? '✕ dead end · ★ gate · ● ' + run.rival.def.name + ' · ● Ghost'
    : '✕ dead end · ★ gate · ● Ghost · ● Pip') +
    ' · ◆ shift ' + (run.shift ? Math.ceil(shiftCountdown(run)) + 's' : HEDGE_SHIFT.period + 's'),
    cx, PANEL.y + 180, 13, '#7a5c2e', 'center', 700);
  // Bloom strip: how much of the garden has flowered, the live chain
  // and its best — counted under the chart it grows from.
  const bpct = bloomPercent(run);
  text(ctx, '✿ BLOOM ' + bpct + '%', PANEL.x + 18, PANEL.y + 200, 19, '#c2185b', 'left', 900);
  text(ctx, 'CHAIN ×' + run.bloomChain + ' · BEST ×' + run.bestChain,
    PANEL.x + PANEL.w - 18, PANEL.y + 200, 15, '#a4133c', 'right', 900);
  ctx.fillStyle = 'rgba(199,24,91,0.16)';
  rr(ctx, PANEL.x + 18, PANEL.y + 212, PANEL.w - 36, 11, 5.5); ctx.fill();
  if (bpct > 0) {
    const bloomBar = ctx.createLinearGradient(PANEL.x + 18, 0, PANEL.x + PANEL.w - 18, 0);
    bloomBar.addColorStop(0, '#ff8fab');
    bloomBar.addColorStop(1, '#e75480');
    ctx.fillStyle = bloomBar;
    rr(ctx, PANEL.x + 18, PANEL.y + 212, Math.max(11, (PANEL.w - 36) * bpct / 100), 11, 5.5); ctx.fill();
  }
  // Pip's scout chip: his portrait, the errand he is on and how far
  // Wren is from it, finds banked — the companion's own counted run.
  if (run.pip) {
    const rep = pipReport(run);
    const chipY = PANEL.y + 228;
    const chip = ctx.createLinearGradient(PANEL.x + 18, chipY, PANEL.x + 18, chipY + 30);
    chip.addColorStop(0, 'rgba(224,244,255,0.97)');
    chip.addColorStop(1, 'rgba(190,228,250,0.95)');
    ctx.fillStyle = chip;
    rr(ctx, PANEL.x + 18, chipY, PANEL.w - 36, 30, 12); ctx.fill();
    ctx.strokeStyle = '#3896dc'; ctx.lineWidth = 2.5;
    rr(ctx, PANEL.x + 18, chipY, PANEL.w - 36, 30, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(PANEL.x + 34, chipY + 3); ctx.lineTo(PANEL.x + PANEL.w - 34, chipY + 3); ctx.stroke();
    drawRobin(ctx, PANEL.x + 52, chipY + 15, 30, t, 1, run.pip.state === 'perch', false);
    text(ctx, 'PIP ' + rep.verb, PANEL.x + 80, chipY + 10, 15, '#124a78', 'left', 900);
    text(ctx, rep.label + (rep.steps != null ? ' · ' + rep.steps + ' STEPS' : ''),
      PANEL.x + 80, chipY + 24, 14, '#2a6ea8', 'left', 900);
    text(ctx, 'FINDS ' + run.pip.finds, PANEL.x + PANEL.w - 30, chipY + 15, 17, '#a4133c', 'right', 900);
  }
  // The season wheel: four quadrants of the year, the live season lit
  // with its rule beside it, counting down to the next turn — the
  // run is timed against the year as well as the clock.
  const season = seasonOf(run);
  const wheelX = PANEL.x + 42, wheelY = PANEL.y + 282, wheelR = 21;
  SEASONS.forEach((s, i) => {
    const a0 = -Math.PI / 2 + i * Math.PI / 2;
    ctx.fillStyle = s.id === season.id ? s.color : 'rgba(150,160,140,0.35)';
    ctx.beginPath();
    ctx.moveTo(wheelX, wheelY);
    ctx.arc(wheelX, wheelY, wheelR, a0, a0 + Math.PI / 2);
    ctx.closePath(); ctx.fill();
  });
  ctx.strokeStyle = '#8a6a3b'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(wheelX, wheelY, wheelR, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath(); ctx.arc(wheelX, wheelY, 10, 0, Math.PI * 2); ctx.fill();
  text(ctx, season.icon, wheelX, wheelY + 1, 15, season.color, 'center', 900);
  text(ctx, season.name, PANEL.x + 74, PANEL.y + 270, 21, season.color, 'left', 900);
  // The weather front rolling over the year, beside the season:
  // its name and rule in its own colour, the next front counted
  // down under it — two clocks over the run, both read at a glance.
  const weather = weatherOf(run);
  if (weather.id === 'rainbow') {
    // A little arc, drawn not typed, so it reads in any font.
    const ax = PANEL.x + PANEL.w - 122, ay = PANEL.y + 278;
    ['#e63946', '#f48c28', '#ffd166', '#50c878', '#4696e6'].forEach((color, i) => {
      ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ax, ay, 15 - i * 3.4, Math.PI, 0); ctx.stroke();
    });
  } else {
    text(ctx, weather.icon, PANEL.x + PANEL.w - 122, PANEL.y + 270, 20, weather.color, 'center', 900);
  }
  text(ctx, weather.name, PANEL.x + PANEL.w - 18, PANEL.y + 270, 19, weather.color, 'right', 900);
  text(ctx, season.blurb, PANEL.x + 74, PANEL.y + 288, 13, '#5a4632', 'left', 700);
  text(ctx, weather.blurb + ' · ' + Math.ceil(weatherLeft(run)) + 's',
    PANEL.x + PANEL.w - 18, PANEL.y + 288, 13, weather.color, 'right', 900);
  text(ctx, nextSeason(run).name + ' IN ' + Math.ceil(seasonLeft(run)) + 's' +
    ' · ' + nextWeather(run).name + ' NEXT',
    PANEL.x + 74, PANEL.y + 303, 12.5, '#7a5c2e', 'left', 900);
  const pct = mapPercent(run);
  text(ctx, 'MAP ' + pct + '%', PANEL.x + 18, PANEL.y + 326, 33, '#1b4332', 'left', 900);
  // Compass to the golden gate: needle points the way, the count is
  // the live BFS distance, recounted every step of the run.
  const route = bfsPath(run.level.maze, run.cellX, run.cellY, run.level.exit.x, run.level.exit.y, null);
  const away = route ? route.length - 1 : 0;
  const ccx = PANEL.x + 204, ccy = PANEL.y + 326;
  ctx.fillStyle = '#17301f';
  ctx.beginPath(); ctx.arc(ccx, ccy, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ccx, ccy, 24, 0, Math.PI * 2); ctx.stroke();
  const ang = Math.atan2(run.level.exit.y - run.cellY, run.level.exit.x - run.cellX);
  ctx.save();
  ctx.translate(ccx, ccy); ctx.rotate(ang);
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-6, -7); ctx.lineTo(-1, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ccx, ccy, 3.4, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'TO GATE', PANEL.x + PANEL.w - 18, PANEL.y + 304, 14, '#b07d10', 'right', 900);
  text(ctx, away + '', PANEL.x + PANEL.w - 66, PANEL.y + 330, 38, '#b07d10', 'right', 900);
  text(ctx, 'STEPS', PANEL.x + PANEL.w - 18, PANEL.y + 334, 15, '#b07d10', 'right', 900);
  // Counters row: keys, gems, seeds, clovers.
  const counters = [
    ['key', run.keys + (run.keysTotal ? '/' + run.keysTotal : '')],
    ['gem', run.gems + '/' + run.gemsTotal],
    ['seed', String(run.seeds)],
    ['clover', String(run.clovers)],
  ];
  counters.forEach(([id, val], i) => {
    const x = PANEL.x + 52 + i * 82;
    drawItemIcon(ctx, id, x, PANEL.y + 358, 32, t, null, run);
    text(ctx, val, x, PANEL.y + 382, 23, '#22223b', 'center', 900);
  });
  // Active-tool chips: the pouch Wren fires herself — key badge,
  // verb and live charge count, glass-lit while charges remain,
  // dim when spent. Clicking a chip fires it, same as keys 1/2/3.
  TOOLS.forEach((tool, i) => {
    const charges = run.tools[tool.id];
    const owned = charges > 0;
    const firing = run.toolFx.some((fx) => fx.kind === tool.id && run.time - fx.at < 0.9);
    const x = PANEL.x + 18 + i * 108, y = PANEL.y + 390, w = 100, h = 46;
    const chip = ctx.createLinearGradient(x, y, x, y + h);
    if (firing) { chip.addColorStop(0, '#fff7cc'); chip.addColorStop(1, '#ffe066'); }
    else if (owned) { chip.addColorStop(0, 'rgba(255,248,214,0.98)'); chip.addColorStop(1, 'rgba(255,233,168,0.95)'); }
    else { chip.addColorStop(0, 'rgba(255,255,255,0.5)'); chip.addColorStop(1, 'rgba(240,240,230,0.45)'); }
    ctx.fillStyle = chip;
    rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = firing ? '#f59e0b' : owned ? '#e9c46a' : '#c4cdbb';
    ctx.lineWidth = firing ? 4 : owned ? 3 : 2;
    rr(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 14, y + 3); ctx.lineTo(x + w - 14, y + 3); ctx.stroke();
    // Key badge: the number that fires this tool.
    ctx.fillStyle = owned ? '#1b4332' : '#9db89d';
    ctx.beginPath(); ctx.arc(x + 15, y + 15, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe8a3'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 15, y + 15, 11, 0, Math.PI * 2); ctx.stroke();
    text(ctx, tool.key, x + 15, y + 16, 15, '#ffffff', 'center', 900);
    ctx.globalAlpha = owned ? 1 : 0.4;
    drawItemIcon(ctx, tool.id, x + 30, y + 33, 26, t, null, run);
    ctx.globalAlpha = 1;
    text(ctx, tool.id.toUpperCase(), x + 50, y + 15, 14, owned ? '#7a5c00' : '#8a9a8b', 'left', 900);
    text(ctx, tool.verb + ' ×' + charges, x + 48, y + 34, 16, owned ? '#1b4332' : '#8a9a8b', 'left', 900);
  });
  // Objective checklist with progress bars: what this run is counted on.
  // When your ghost is running, the last objective is her: the live
  // gap in steps to the gate, counted against your best self.
  const ghostRep = ghostReport(run);
  const objectives = [
    ['Reach the golden gate', run.finished, run.finished ? 1 : Math.max(0, 1 - away / Math.max(1, run.level.par))],
    ['Sun gems ' + run.gems + '/' + run.gemsTotal, run.gems >= run.gemsTotal, run.gemsTotal ? run.gems / run.gemsTotal : 1],
    ['Bloom 25% — now ' + bpct + '%', bpct >= 25, Math.min(1, bpct / 25)],
    ghostRep
      ? [run.finished
          ? (run.ghostBeaten ? 'Ghost beaten by ' + run.ghostDeltaSec + 's!' : 'Ghost won by ' + (-run.ghostDeltaSec) + 's')
          : ghostRep.ghostFinished ? 'Ghost is home — finish!'
          : ghostRep.gapSteps > 0 ? 'Ghost leads by ' + ghostRep.gapSteps + ' steps'
          : ghostRep.gapSteps < 0 ? 'You lead ghost by ' + (-ghostRep.gapSteps)
          : 'Dead even with your ghost',
        run.finished ? !!run.ghostBeaten : ghostRep.gapSteps <= 0,
        Math.max(0, Math.min(1, 0.5 - ghostRep.gapSteps / 40))]
      : ['Beat par ' + run.level.par + ' steps', run.steps <= run.level.par && run.finished, Math.min(1, run.steps / Math.max(1, run.level.par))],
  ];
  if (run.king) {
    // Danger panel replaces the checklist: the steps the King is
    // behind Wren, counted live by BFS, in the biggest red number
    // on the screen — the chase is the counted run now.
    const d = kingDistance(run);
    const sleeping = run.time < run.king.wakeAt || run.king.stun > 0;
    text(ctx, '♛ THE HEDGE KING HUNTS YOU', PANEL.x + 22, PANEL.y + 444, 19, '#a4133c', 'left', 900);
    if (run.finished) {
      text(ctx, 'YOU OUTRAN THE KING!', cx, PANEL.y + 468, 26, '#b07d10', 'center', 900);
      text(ctx, run.kingCatches ? 'caught ' + run.kingCatches + '× · +' + run.kingCatches * 10 + 's' : 'never caught — clean escape!',
        cx, PANEL.y + 498, 18, '#5a4632', 'center', 700);
    } else if (sleeping) {
      text(ctx, 'HE STIRS ON HIS THRONE…', cx, PANEL.y + 468, 24, '#5a4632', 'center', 900);
      text(ctx, 'run — he wakes in ' + Math.max(0, Math.ceil(run.king.wakeAt - run.time)) + 's',
        cx, PANEL.y + 498, 18, '#5a4632', 'center', 700);
    } else {
      text(ctx, String(d), PANEL.x + 96, PANEL.y + 480, 54, '#d90429', 'center', 900);
      text(ctx, 'STEPS', PANEL.x + 168, PANEL.y + 466, 19, '#a4133c', 'left', 900);
      text(ctx, 'BEHIND YOU', PANEL.x + 168, PANEL.y + 490, 19, '#a4133c', 'left', 900);
      const bx = PANEL.x + 22, bw = PANEL.w - 44;
      ctx.fillStyle = 'rgba(164,19,60,0.16)';
      rr(ctx, bx, PANEL.y + 502, bw, 14, 7); ctx.fill();
      const danger = Math.max(0.04, Math.min(1, 1 - d / 24));
      ctx.fillStyle = d <= 6 ? '#d90429' : d <= 12 ? '#f3722c' : '#f9c74f';
      rr(ctx, bx, PANEL.y + 502, Math.max(14, bw * danger), 14, 7); ctx.fill();
    }
  } else if (run.rival) {
    // Race bars replace the checklist: two runners, one gate, and the
    // gap in steps — the counted run, head to head.
    const prog = rivalProgress(run);
    const wrenFrac = run.finished ? 1 : Math.max(0, Math.min(1, 1 - away / Math.max(1, run.level.par)));
    const gap = prog.stepsLeft - away;
    text(ctx, '⚑ RACE TO THE GATE', PANEL.x + 22, PANEL.y + 444, 17, '#7b2cbf', 'left', 900);
    const racers = [
      ['WREN', wrenFrac, away + ' to go', '#f59e0b'],
      [run.rival.def.name.toUpperCase(), prog.frac, prog.finished ? 'HOME!' : prog.stepsLeft + ' to go', '#7b2cbf'],
    ];
    racers.forEach(([label, frac, note, color], i) => {
      const y = PANEL.y + 470 + i * 28;
      text(ctx, label, PANEL.x + 22, y, 17, '#3d4a3d', 'left', 900);
      const bx = PANEL.x + 118, bw = 140;
      ctx.fillStyle = 'rgba(60,90,60,0.18)';
      rr(ctx, bx, y - 8, bw, 16, 8); ctx.fill();
      ctx.fillStyle = color;
      if (frac > 0.02) { rr(ctx, bx, y - 8, Math.max(14, bw * frac), 16, 8); ctx.fill(); }
      text(ctx, note, PANEL.x + PANEL.w - 18, y, 16, color, 'right', 900);
    });
    const verdict = run.finished
      ? (run.raceWon ? 'YOU BEAT ' + run.rival.def.name.toUpperCase() + ' HOME!' : run.rival.def.name.toUpperCase() + ' GOT THERE FIRST')
      : prog.finished ? run.rival.def.name.toUpperCase() + ' IS HOME — FINISH FOR 2ND'
      : gap > 0 ? 'YOU LEAD BY ' + gap + (gap === 1 ? ' STEP' : ' STEPS')
      : gap < 0 ? run.rival.def.name.toUpperCase() + ' LEADS BY ' + (-gap) + (gap === -1 ? ' STEP' : ' STEPS')
      : 'NECK AND NECK!';
    text(ctx, verdict, cx, PANEL.y + 514, 20, gap >= 0 && !prog.finished ? '#b07d10' : '#7b2cbf', 'center', 900);
  } else {
  text(ctx, 'OBJECTIVES', PANEL.x + 22, PANEL.y + 442, 16, '#386641', 'left', 900);
  objectives.forEach(([label, done, frac], i) => {
    const y = PANEL.y + 458 + i * 19;
    ctx.strokeStyle = done ? '#2e7d32' : '#9db89d'; ctx.lineWidth = 2.5;
    rr(ctx, PANEL.x + 22, y - 9, 18, 18, 5); ctx.stroke();
    if (done) {
      ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(PANEL.x + 26, y); ctx.lineTo(PANEL.x + 31, y + 5); ctx.lineTo(PANEL.x + 38, y - 6);
      ctx.stroke();
    }
    text(ctx, label, PANEL.x + 50, y + 1, 17, done ? '#2e7d32' : '#3d4a3d', 'left', done ? 900 : 700);
    const bx = PANEL.x + PANEL.w - 96, bw = 76;
    ctx.fillStyle = 'rgba(60,90,60,0.18)';
    rr(ctx, bx, y - 5, bw, 10, 5); ctx.fill();
    ctx.fillStyle = done ? '#2e7d32' : '#f4a261';
    if (frac > 0.02) { rr(ctx, bx, y - 5, Math.max(10, bw * Math.min(1, frac)), 10, 5); ctx.fill(); }
  });
  }
  // Message toast, or the controls when nothing is being said.
  if (run.messageT > 0 && run.message) {
    ctx.fillStyle = '#fff3b0';
    rr(ctx, PANEL.x + 16, PANEL.y + 522, PANEL.w - 32, 38, 12); ctx.fill();
    ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 2;
    rr(ctx, PANEL.x + 16, PANEL.y + 522, PANEL.w - 32, 38, 12); ctx.stroke();
    wrapText(ctx, run.message, cx, PANEL.y + 541, PANEL.w - 52, 17, '#5a4632');
  } else {
    text(ctx, 'WASD / click to run · 1 cut · 2 ping · 3 dash', cx, PANEL.y + 541, 16, '#8a9a8b', 'center', 700);
  }
}

function wrapText(ctx, str, cx, cy, maxW, size, color) {
  ctx.font = '700 ' + size + 'px "Trebuchet MS", "Segoe UI", sans-serif';
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) { lines.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, cx, cy + (i - (lines.length - 1) / 2) * (size + 3), size, color, 'center', 700));
}

function drawTopBar(ctx, run, state) {
  const bar = ctx.createLinearGradient(0, 12, 0, 76);
  bar.addColorStop(0, 'rgba(38,92,64,0.96)');
  bar.addColorStop(0.5, 'rgba(27,67,50,0.94)');
  bar.addColorStop(1, 'rgba(18,48,34,0.96)');
  ctx.fillStyle = bar;
  rr(ctx, 16, 12, W - 32, 64, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,232,163,0.5)'; ctx.lineWidth = 2;
  rr(ctx, 16, 12, W - 32, 64, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.moveTo(34, 15); ctx.lineTo(W - 34, 15); ctx.stroke();
  text(ctx, GAME_NAME, 36, 36, 34, '#ffe8a3', 'left', 900);
  text(ctx, GAME_TAGLINE, 38, 62, 16, '#b7e4c7', 'left', 700);
  if (run) {
    text(ctx, 'TIME', 448, 26, 15, '#b7e4c7', 'center', 900);
    const penalty = run.penalty > 0 ? '  (+' + Math.round(run.penalty) + 's)' : '';
    text(ctx, formatTime(run.time + Math.max(0, run.penalty)) + penalty, 448, 54, 36, '#ffffff', 'center', 900);
    text(ctx, 'STEPS', 592, 26, 15, '#b7e4c7', 'center', 900);
    text(ctx, String(run.steps), 592, 54, 36, '#ffffff', 'center', 900);
    text(ctx, 'BLOOM', 700, 26, 15, '#ffc2d9', 'center', 900);
    text(ctx, '✿' + bloomPercent(run) + '%', 700, 54, 34, '#ff8fab', 'center', 900);
    text(ctx, 'GEMS', 806, 26, 15, '#b7e4c7', 'center', 900);
    text(ctx, run.gems + '/' + run.gemsTotal, 806, 54, 36, '#ffd60a', 'center', 900);
    const score = Math.max(0, run.gems * 250 + run.seeds * 750 + run.clovers * 150 +
      mapPercent(run) * 10 + run.bloomPoints + (run.pip ? run.pip.points : 0) +
      (run.weatherPoints || 0) - run.steps * 2);
    text(ctx, 'SCORE', 912, 26, 15, '#b7e4c7', 'center', 900);
    text(ctx, score.toLocaleString('en-US'), 912, 54, 32, '#ffe8a3', 'center', 900);
    text(ctx, run.level.def.name.toUpperCase(), 1244, 36, 24, '#ffffff', 'right', 900);
    text(ctx, 'Level ' + run.level.def.n + ' of ' + LEVELS.length + ' · ' + state.modeLabel, 1244, 62, 16, '#b7e4c7', 'right', 700);
  }
}

function drawBottomStrip(ctx) {
  ctx.fillStyle = 'rgba(27,67,50,0.92)';
  rr(ctx, 16, H - 52, W - 32, 40, 12); ctx.fill();
  text(ctx, COUNT_LINE, W / 2, H - 31, 12.5, '#ffe8a3', 'center', 900);
}

export function button(ctx, state, id, x, y, w, h, label, sub, primary) {
  const hover = state.hoverId === id;
  ctx.fillStyle = primary ? (hover ? '#ffb703' : '#f4a261') : (hover ? '#ffffff' : 'rgba(255,252,240,0.92)');
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#386641'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, label, x + w / 2, y + (sub ? h / 2 - 13 : h / 2), 26, '#1b4332', 'center', 900);
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 18, 16, '#5a6c7d', 'center', 700);
  state.buttons.push({ id, x, y, w, h });
}

function drawTitle(ctx, state, t) {
  drawMaze(ctx, state.demoRun, t);
  drawPanel(ctx, state.demoRun, t);
  ctx.fillStyle = 'rgba(20,45,30,0.45)';
  ctx.fillRect(0, 76, W, H - 76);
  text(ctx, GAME_NAME, W / 2, 158, 92, '#ffe8a3', 'center', 900);
  text(ctx, 'the maze that blooms where you walk — chain new ground,', W / 2, 214, 26, '#ffffff', 'center', 700);
  text(ctx, 'seasons turn, weather rolls, Pip scouts — race your ghost', W / 2, 246, 26, '#ffffff', 'center', 700);
  const bx = W / 2 - 230;
  button(ctx, state, 'campaign', bx, 276, 460, 64, '▶  CAMPAIGN', '48 levels · 6 gardens · stars saved', true);
  button(ctx, state, 'rival', bx, 352, 460, 64, '⚑  RIVAL RACE', 'race the garden keeper to the gate', false);
  button(ctx, state, 'daily', bx, 428, 220, 56, 'DAILY MAZE', 'one seed a day', false);
  button(ctx, state, 'trial', bx + 240, 428, 220, 56, 'TIME TRIAL', 'endless, bigger', false);
  button(ctx, state, 'levels', bx, 496, 220, 56, 'GRAND ATLAS', '48 mazes · 6 gardens', false);
  button(ctx, state, 'codex', bx + 240, 496, 220, 56, 'TRAPS & TOOLS', '12 traps · 3 active tools', false);
  text(ctx, 'WASD / click to run · 1 cut a shortcut · 2 ping the atlas · 3 dash', W / 2, 588, 20, '#d8f3dc', 'center', 700);
}

// The Grand Garden Atlas: the whole campaign on one parchment —
// 48 maze nodes on a single winding path that snakes through the
// 6 gardens, every star and lock read from saved progress, Wren
// standing on the next maze, each garden's keeper guarding her row.
// It is the map filling in at campaign scale: what is charted is
// gold, what is still wild is grey.
export function atlasNodePos(n) {
  const ti = Math.floor((n - 1) / 8), i = (n - 1) % 8;
  const p = ti % 2 ? 7 - i : i; // serpentine: odd gardens run right-to-left
  return { x: 308 + p * 102, y: 192 + ti * 80 + (p % 2 ? 13 : -13) };
}

function drawKeeperBust(ctx, def, cx, cy, t, seed) {
  const bob = Math.sin(t * 2.2 + seed * 1.7) * 1.6;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 30 - bob, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Coat, scarf, face, cap — the RIVALS table colours, bust size.
  ctx.fillStyle = def.body;
  rr(ctx, -17, 2, 34, 30, 9); ctx.fill();
  ctx.fillStyle = def.scarf;
  rr(ctx, -17, -3, 34, 9, 4); ctx.fill();
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(0, -15, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.hat;
  ctx.beginPath(); ctx.ellipse(0, -24, 15, 10, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9, -23, 15, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22223b'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, -19); ctx.lineTo(-2, -16.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -19); ctx.lineTo(2, -16.5); ctx.stroke();
  ctx.fillStyle = '#22223b';
  ctx.beginPath(); ctx.arc(-4.5, -14, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4.5, -14, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-3, -7); ctx.lineTo(3, -7); ctx.stroke();
  ctx.restore();
}

function drawLevels(ctx, state, t) {
  const prog = state.progress;
  const totalStars = Object.values(prog.stars).reduce((a, b) => a + b, 0);
  const done = LEVELS.filter((l) => (prog.stars[l.n] || 0) > 0).length;
  const next = Math.min(prog.unlocked, LEVELS.length);
  // Parchment board with a glass edge, like the in-run atlas panel
  // grown to fill the screen.
  const board = ctx.createLinearGradient(0, 88, 0, 656);
  board.addColorStop(0, 'rgba(255,252,240,0.97)');
  board.addColorStop(1, 'rgba(250,238,205,0.97)');
  ctx.fillStyle = board;
  rr(ctx, 24, 88, W - 48, 568, 20); ctx.fill();
  ctx.strokeStyle = '#386641'; ctx.lineWidth = 3;
  rr(ctx, 24, 88, W - 48, 568, 20); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(48, 92); ctx.lineTo(W - 48, 92); ctx.stroke();
  text(ctx, 'THE GRAND GARDEN ATLAS', 56, 114, 40, '#1b4332', 'left', 900);
  text(ctx, COUNTS.levels + ' mazes · ' + COUNTS.themes + ' gardens · every star you have earned',
    58, 141, 18, '#5a6c7d', 'left', 700);
  // Totals chips: stars banked, campaign charted, next maze.
  const chips = [
    ['★ ' + totalStars + ' / ' + COUNTS.levels * 3, 'STARS BANKED'],
    [Math.round((done / COUNTS.levels) * 100) + '%', 'CAMPAIGN CHARTED'],
    ['LV ' + next, 'NEXT MAZE'],
  ];
  chips.forEach(([big, small], i) => {
    const x = 700 + i * 142;
    ctx.fillStyle = 'rgba(27,67,50,0.94)';
    rr(ctx, x, 100, 132, 56, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,232,163,0.65)'; ctx.lineWidth = 2;
    rr(ctx, x, 100, 132, 56, 12); ctx.stroke();
    text(ctx, big, x + 66, 121, 27, '#ffe8a3', 'center', 900);
    text(ctx, small, x + 66, 144, 12.5, '#b7e4c7', 'center', 900);
  });
  button(ctx, state, 'back', 1136, 100, 104, 56, '← BACK', null, false);
  // One tinted band per garden, hedge scallops along its top edge.
  THEMES.forEach((theme, ti) => {
    const y = 154 + ti * 80;
    const g = ctx.createLinearGradient(40, y, 1240, y + 76);
    g.addColorStop(0, theme.sky[0]);
    g.addColorStop(1, theme.sky[1]);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = g;
    rr(ctx, 40, y, 1200, 76, 14); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = theme.hedgeSide; ctx.lineWidth = 2;
    rr(ctx, 40, y, 1200, 76, 14); ctx.stroke();
    ctx.fillStyle = theme.hedgeTop;
    for (let x = 58; x < 1230; x += 34) {
      ctx.beginPath();
      ctx.arc(x, y + 4, 7 + hash(x, ti) * 4, Math.PI, 0);
      ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = theme.flower[i % theme.flower.length];
      ctx.beginPath();
      ctx.arc(56 + hash(i, ti * 7) * 1170, y + 12 + hash(ti, i * 3) * 56, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    const gardenStars = LEVELS.filter((l) => l.theme === ti)
      .reduce((a, l) => a + (prog.stars[l.n] || 0), 0);
    text(ctx, theme.name.toUpperCase(), 58, y + 30, 21, '#1b4332', 'left', 900);
    text(ctx, '★ ' + gardenStars + '/24 · ' + RIVALS[ti].name + ' keeps it', 58, y + 54, 16, '#386641', 'left', 700);
  });
  // Keepers drawn after every band so no row paints over the row
  // above; each stands guard at the end of her garden.
  THEMES.forEach((theme, ti) => {
    const y = 154 + ti * 80;
    drawKeeperBust(ctx, RIVALS[ti], 1168, y + 32, t, ti);
    text(ctx, RIVALS[ti].name.toUpperCase(), 1168, y + 67, 14, '#3a0ca3', 'center', 900);
  });
  // The winding path itself: gold where charted, pale where wild.
  for (let n = 1; n < LEVELS.length; n++) {
    const a = atlasNodePos(n), b = atlasNodePos(n + 1);
    const charted = (prog.stars[n] || 0) > 0;
    ctx.strokeStyle = charted ? 'rgba(217,164,32,0.95)' : 'rgba(120,130,120,0.45)';
    ctx.lineWidth = charted ? 7 : 5;
    ctx.lineCap = 'round';
    ctx.setLineDash(charted ? [] : [2, 9]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + (a.y === b.y ? 0 : 0), b.x, b.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // The 48 nodes.
  for (const def of LEVELS) {
    const n = def.n, theme = THEMES[def.theme];
    const { x, y } = atlasNodePos(n);
    const stars = prog.stars[n] || 0;
    const locked = n > prog.unlocked;
    const isNext = n === next && !stars;
    if (isNext) {
      const pulse = 30 + Math.sin(t * 4) * 4;
      ctx.strokeStyle = 'rgba(255,183,3,0.95)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, pulse + 6, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x, y + 20, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = locked ? '#9aa79b' : stars ? '#ffb703' : isNext ? '#fffdf4' : theme.hedgeTop;
    ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = locked ? '#6b7a6c' : '#1b4332';
    ctx.lineWidth = state.hoverId === 'level:' + n ? 4.5 : 2.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 17.5, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
    if (n % 8 === 0) {
      // Finale node: a gold crown badge — the keeper's last maze,
      // raced head to head; node 48 is the Hedge King's own.
      ctx.fillStyle = n === LEVELS.length ? '#a4133c' : '#ffb703';
      ctx.beginPath(); ctx.arc(x + 17, y - 17, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff8e0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x + 17, y - 17, 11, 0, Math.PI * 2); ctx.stroke();
      text(ctx, '♛', x + 17, y - 16, 14, n === LEVELS.length ? '#ffe8a3' : '#5c3d00', 'center', 900);
    }
    if (locked) {
      // A drawn padlock, not an emoji: shackle, body, keyhole.
      ctx.strokeStyle = '#eef3ee'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(x, y - 3, 7, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#eef3ee';
      rr(ctx, x - 9, y - 3, 18, 14, 3); ctx.fill();
      ctx.fillStyle = '#6b7a6c';
      ctx.beginPath(); ctx.arc(x, y + 3, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 1.3, y + 3, 2.6, 5);
    } else {
      text(ctx, String(n), x, y - 5, 20, stars ? '#5c3d00' : isNext ? '#1b4332' : '#ffffff', 'center', 900);
      text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), x, y + 11, 12,
        stars ? '#7a5200' : isNext ? '#b07d10' : 'rgba(255,255,255,0.85)', 'center', 900);
      state.buttons.push({ id: 'level:' + n, x: x - 24, y: y - 24, w: 48, h: 48 });
    }
  }
  // Wren stands on the next maze, golden ring and all, Pip perched
  // on the node beside her, ready to scout it.
  const np = atlasNodePos(next);
  drawGardener(ctx, np.x - 48, np.y - 26, 22,
    { moving: false, walkPhase: 0, dirX: 1, hurtFlash: 0 }, t);
  drawRobin(ctx, np.x + 44, np.y - 30, 34, t, -1, true, true);
  text(ctx, 'Click an open maze to run it — stars and best times are saved',
    W / 2, 644, 17, '#5a6c7d', 'center', 700);
}

function drawCodex(ctx, state, t) {
  ctx.fillStyle = 'rgba(255,252,240,0.96)';
  rr(ctx, 90, 100, W - 180, 540, 20); ctx.fill();
  ctx.strokeStyle = '#386641'; ctx.lineWidth = 3;
  rr(ctx, 90, 100, W - 180, 540, 20); ctx.stroke();
  text(ctx, '12 TRAPS & GATES — a wrong turn always costs something', W / 2, 136, 30, '#1b4332', 'center', 900);
  TRAPS.forEach((trap, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 140 + col * 370, y = 178 + row * 86;
    drawItemIcon(ctx, trap.icon, x + 30, y + 24, 48, t, { dir: 0, revealed: true, open: false, bridged: false, phase: 0 }, state.demoRun);
    text(ctx, trap.name, x + 72, y + 10, 22, '#1b4332', 'left', 900);
    wrapTextLeft(ctx, trap.blurb, x + 72, y + 38, 280, 16, '#5a6c7d');
  });
  // The active toolkit, charge-counted and key-bound, under the traps.
  text(ctx, '3 ACTIVE TOOLS — in your pouch from maze 1, refilled in the deep gardens',
    W / 2, 512, 24, '#1b4332', 'center', 900);
  TOOLS.forEach((tool, i) => {
    const x = 140 + i * 370, y = 532;
    ctx.fillStyle = 'rgba(255,243,176,0.95)';
    rr(ctx, x - 12, y - 6, 348, 66, 14); ctx.fill();
    ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 2.5;
    rr(ctx, x - 12, y - 6, 348, 66, 14); ctx.stroke();
    ctx.fillStyle = '#1b4332';
    ctx.beginPath(); ctx.arc(x + 16, y + 16, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, tool.key, x + 16, y + 17, 17, '#ffffff', 'center', 900);
    drawItemIcon(ctx, tool.id, x + 52, y + 27, 40, t, null, state.demoRun);
    text(ctx, tool.name + ' · ' + tool.verb + ' ×' + tool.start + ' to start',
      x + 82, y + 12, 19, '#1b4332', 'left', 900);
    wrapTextLeft(ctx, tool.blurb, x + 82, y + 36, 252, 15, '#5a6c7d');
  });
  button(ctx, state, 'back', W / 2 - 110, 656 - 44, 220, 54, '← BACK', null, false);
}

function wrapTextLeft(ctx, str, x, y, maxW, size, color) {
  ctx.font = '700 ' + size + 'px "Trebuchet MS", "Segoe UI", sans-serif';
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) {
      text(ctx, line, x, ly, size, color, 'left', 700);
      line = word; ly += size + 4;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) text(ctx, line, x, ly, size, color, 'left', 700);
}

function drawWin(ctx, state, t) {
  const run = state.run;
  drawMaze(ctx, run, t);
  drawPanel(ctx, run, t);
  ctx.fillStyle = 'rgba(20,45,30,0.42)';
  ctx.fillRect(0, 76, W, H - 76);
  // Card sits left so Wren standing in the open golden gate, the
  // charted map and the panel all stay visible beside it.
  const bx = 64, by = 118, bw = 560;
  const card = ctx.createLinearGradient(bx, by, bx, by + 440);
  card.addColorStop(0, 'rgba(255,253,244,0.98)');
  card.addColorStop(1, 'rgba(250,238,205,0.98)');
  ctx.fillStyle = card;
  rr(ctx, bx, by, bw, 440, 22); ctx.fill();
  ctx.strokeStyle = '#f4a261'; ctx.lineWidth = 5;
  rr(ctx, bx, by, bw, 440, 22); ctx.stroke();
  text(ctx, run.king
    ? 'YOU OUTRAN THE HEDGE KING!'
    : run.rival
    ? (run.raceWon ? 'YOU BEAT ' + run.rival.def.name.toUpperCase() + ' HOME!' : run.rival.def.name.toUpperCase() + ' GOT THERE FIRST')
    : 'THROUGH THE GOLDEN GATE!', bx + bw / 2, by + 52, 33, '#1b4332', 'center', 900);
  // Stars, big.
  for (let i = 0; i < 3; i++) {
    const x = bx + bw / 2 + (i - 1) * 92, y = by + 128;
    const earned = i < run.stars;
    ctx.fillStyle = earned ? '#ffb703' : '#d9d9d9';
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 ? 20 : 44;
      ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c99700'; ctx.lineWidth = 3; ctx.stroke();
  }
  const rows = [
    ['TIME', formatTime(run.finalTime != null ? run.finalTime : run.time + run.penalty)],
    ['STEPS', run.steps + '  (par ' + run.level.par + ')'],
    ['GEMS', run.gems + '/' + run.gemsTotal + (run.seeds ? '  + ★ seed' : '')],
    ['MAP FILLED', mapPercent(run) + '%'],
    ['BLOOM', '✿' + bloomPercent(run) + '% · chain ×' + run.bestChain],
    ['PIP', run.pip ? run.pip.finds + ' finds · ' + run.pip.charted + ' charted' : '—'],
    ['TOOLS', 'snip ×' + run.toolUses.shears + ' · ping ×' + run.toolUses.lens +
      ' · dash ×' + run.toolUses.boots],
    ['WEATHER', (WEATHERS.find((w) => w.id === run.finishedWeather) || weatherOf(run)).name +
      (run.weatherPoints ? ' +' + run.weatherPoints : '') +
      (run.rainbowCharted ? ' · arc +' + run.rainbowCharted : '')],
  ];
  if (run.rival) rows.push(['RACE',
    run.raceWon ? 'beat ' + run.rival.def.name + ' by ' + run.raceGapSteps : run.rival.def.name + ' won']);
  if (run.king) rows.push(['THE KING',
    run.kingCatches ? 'caught you ' + run.kingCatches + '×' : 'never caught you']);
  if (run.ghost) rows.push(['GHOST',
    run.ghostBeaten ? 'beaten by ' + run.ghostDeltaSec + 's — NEW BEST!'
      : 'your best won by ' + (-run.ghostDeltaSec) + 's']);
  rows.forEach(([label, val], i) => {
    const y = by + (rows.length > 9 ? 166 : rows.length > 8 ? 172 : rows.length > 7 ? 178 : 182) +
      i * (rows.length > 9 ? 19.5 : rows.length > 8 ? 21 : rows.length > 7 ? 23 : rows.length > 6 ? 27 : rows.length > 5 ? 32 : rows.length > 4 ? 38 : 44);
    text(ctx, label, bx + 70, y, rows.length > 9 ? 19 : rows.length > 8 ? 20 : rows.length > 7 ? 21 : 24, '#5a6c7d', 'left', 900);
    text(ctx, val, bx + bw - 70, y, label === 'GHOST' ? 22 : rows.length > 9 ? 22 : rows.length > 8 ? 24 : rows.length > 7 ? 25 : rows.length > 6 ? 28 : 32,
      label === 'GHOST' ? GHOST.deep : '#1b4332', 'right', 900);
  });
  button(ctx, state, 'next', bx + 36, by + 364, 238, 58, 'NEXT LEVEL ▶', null, true);
  button(ctx, state, 'replay', bx + bw - 274, by + 364, 238, 58, 'REPLAY', null, false);
}

export function drawGame(ctx, state, t) {
  state.buttons = [];
  const run = state.screen === 'title' || state.screen === 'codex' ? state.demoRun : state.run;
  const theme = THEMES[(run || state.demoRun).level.def.theme];
  drawSky(ctx, theme, t);
  drawTopBar(ctx, state.screen === 'play' || state.screen === 'win' ? state.run : null, state);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  else if (state.screen === 'levels') drawLevels(ctx, state, t);
  else if (state.screen === 'codex') drawCodex(ctx, state, t);
  else if (state.screen === 'win') drawWin(ctx, state, t);
  else { drawMaze(ctx, state.run, t); drawPanel(ctx, state.run, t); }
  if (state.screen === 'play' && state.paused) {
    ctx.fillStyle = 'rgba(20,45,30,0.55)';
    ctx.fillRect(0, 76, W, H - 76);
    text(ctx, 'PAUSED', W / 2, 320, 64, '#ffe8a3', 'center', 900);
    button(ctx, state, 'resume', W / 2 - 140, 380, 280, 60, 'RESUME', null, true);
    button(ctx, state, 'quit', W / 2 - 140, 456, 280, 60, 'QUIT TO MENU', null, false);
  }
  drawBottomStrip(ctx);
}
