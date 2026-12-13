// ROLE: the run itself — level assembly (traps, treasures, bees placed
// by seed and proven solvable), smooth grid movement with wall sliding,
// the timed-and-counted clock, steps, map filling, the bloom chain
// (every new path cell flowers under Wren's boots, consecutive new
// ground lengthens the chain, backtracking breaks it, bloom percent
// and best chain counted on every run), trap effects, bee patrols, the
// rival keeper who races the true route beside you in Rival Race and
// in every garden's eighth-maze finale, the Hedge King who hunts Wren
// by BFS through the last maze (a catch costs 10s and sends him back
// to his throne stunned), the living hedge that shifts one wall every
// 16 seconds (forecast in amber, solver-checked, atlas redrawn, king
// replanning), the four seasons turning every 20 seconds over the
// run (spring holds the bloom chain and pays double, summer quickens
// Wren and the bees, autumn charts the map wider, winter freezes the
// ponds and puts the hedge to sleep), the weather rolling over the
// seasons every 18 seconds — sunshower paying double for treasures,
// rain grounding the guard bees stingless, a rainbow arcing to the
// most useful unfound treasure and inking the chart around it, a
// breeze carrying Pip and Wren quicker — Pip the robin scout flying
// over the hedges to the most useful unfound thing — key, seed, gem,
// gate — charting the atlas around his flight, perching on each find
// and fluttering back to Wren's shoulder, finds and charted cells
// counted beside the clock, the 3 active tools in Wren's pouch
// from the first maze — shears that snip a hedge cell into a
// shortcut arch, a lens that pings the atlas open in a wide ring,
// boots that dash bee-proof — charges counted on the panel chips,
// refilled by pickups in the deeper gardens, uses counted on the
// finish card, and Your Ghost: every run is recorded cell by cell
// against the clock, the fastest finish on each maze is saved and
// replayed as a translucent cyan Wren racing the exact route and
// pace of that best run, the gap counted in steps to the gate and
// the verdict — beat your ghost by so many seconds, or she beat
// you — on the finish card, star rating and the win — and the
// garden festival's 12 medals, earned live the moment a deed is
// done (a chain grown long, a pouch filled, Pip's fourth find) or
// at the gate (ghost beaten, keeper raced, King outrun, a clean
// run), banked beside the stars, wrong turns into dead ends and
// every sting, thorn and trick gate counted against the clean one,
// and the festival market: gems banked into a purse at the gate,
// spent on six wares — a honey shield that eats a sting, tool
// packs that fatten every run's starting charges, a bell that
// quickens Pip, a ribbon that saves the bloom chain once — and
// the keeper letters: one sealed envelope hidden in a far dead
// end of every maze, its keeper's errand counted in steps on the
// quest chip, carried home to the golden gate for festival
// points and a gold stamp on her atlas row, all six banked
// beside the stars when the whole garden has written back, and
// the Maze Studio: a 25x15 canvas painted with 8 brushes — hedge,
// path, start, gate, gem, bee, vine, thorns — re-proven by the
// BFS solver after every stroke, stamped SOLVABLE with its par
// or SEALED, packed into a one-line share code, and playtested as
// a true level under every rule above, letter and all, and the
// butterfly parade: 4 cocoons hidden in the dead ends of every
// maze, each freed by touch into a fluttering conga that trails
// Wren down her golden ribbon and pollinates nearby path cells
// into bloom and chart, 6 kinds banked beside the stars, all
// four freed flooring the finish at two stars.
// Rendering lives in render.js.

import { THEMES, LEVELS, RIVALS, HEDGE_SHIFT, HEDGE_KING, BLOOM, SEASONS, SEASON_PERIOD, GARDEN_SEASON, WEATHERS, WEATHER_PERIOD, GARDEN_WEATHER, PIP, TOOLS, TOOLKIT, GHOST, MEDALS, MEDAL_POINTS, WARES, LETTERS, LETTER_POINTS, STUDIO, BUTTERFLIES, PARADE } from './data-world.js';
import { generateMaze, bfsPath, bfsDistances, verifyLevel, key, makeRng } from './maze-gen.js';

export const VINE_PERIOD = 6; // seconds per open+close heartbeat

export function buildLevel(def) {
  const maze = generateMaze(def.w, def.h, def.seed, def.braid);
  const rng = makeRng(def.seed ^ 0x9e3779b9);
  const start = { x: 1, y: 1 };
  const exit = { x: def.w - 2, y: def.h - 2 };
  const solution = bfsPath(maze, start.x, start.y, exit.x, exit.y, null);
  const onSolution = new Set(solution.map(([x, y]) => key(x, y)));
  const dist = bfsDistances(maze, start.x, start.y, null);
  const floors = [];
  for (let y = 1; y < def.h - 1; y++)
    for (let x = 1; x < def.w - 1; x++)
      if (maze.grid[y][x] === 0) floors.push({ x, y, d: dist.get(key(x, y)) || 0 });
  const taken = new Set([key(start.x, start.y), key(exit.x, exit.y)]);
  const placed = [];
  const deadEnds = floors.filter((c) => {
    let n = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (maze.grid[c.y + dy][c.x + dx] === 0) n++;
    return n === 1 && c.d > 4;
  });
  const pick = (pool) => {
    const free = pool.filter((c) => !taken.has(key(c.x, c.y)));
    if (!free.length) return null;
    const c = free[Math.floor(rng() * free.length)];
    taken.add(key(c.x, c.y));
    return c;
  };
  const place = (id, cell, extra) => {
    if (cell) placed.push(Object.assign({ id, x: cell.x, y: cell.y }, extra || {}));
    return cell;
  };

  // Brass gates sit ON the solution so they must be opened; each key
  // hides in a dead end reachable before its gate (solver-verified).
  // A gate cell must be a cut point: with it shut, the exit is
  // unreachable even through the braid loops, and a key cell stays
  // reachable on the near side.
  const midSolution = solution.slice(Math.floor(solution.length * 0.4), Math.floor(solution.length * 0.85))
    .map(([x, y]) => ({ x, y }));
  const shuffled = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const shutGates = () => new Set(placed.filter((p) => p.id === 'locked' || p.id === 'pond').map((p) => key(p.x, p.y)));
  const placeGate = (id, extra, tokenId) => {
    for (const cand of shuffled(midSolution)) {
      if (taken.has(key(cand.x, cand.y))) continue;
      const blocked = shutGates();
      blocked.add(key(cand.x, cand.y));
      const reach = bfsDistances(maze, start.x, start.y, blocked);
      if (reach.has(key(exit.x, exit.y))) continue; // bypassable: not a gate
      const tokenPool = deadEnds.filter((c) => reach.has(key(c.x, c.y)) && !taken.has(key(c.x, c.y)));
      const fallback = floors.filter((c) => c.d > 3 && reach.has(key(c.x, c.y)) && !taken.has(key(c.x, c.y)) && !onSolution.has(key(c.x, c.y)));
      const pool = tokenPool.length ? tokenPool : fallback;
      if (!pool.length) continue;
      taken.add(key(cand.x, cand.y));
      place(id, cand, extra);
      place(tokenId, pick(pool));
      return true;
    }
    return false;
  };
  for (let i = 0; i < def.keys; i++) placeGate('locked', { open: false }, 'key');
  // One pond crossing with its bridge switch in later gardens.
  if (def.n >= 25) placeGate('pond', { bridged: false }, 'switch');
  // Vine gates breathe on the solution path; they never seal it for good.
  if (def.n >= 17) place('vine', pick(midSolution), { cut: false, phase: rng() * VINE_PERIOD });
  if (def.n >= 33) place('vine', pick(midSolution), { cut: false, phase: rng() * VINE_PERIOD });
  // A painted fake gate waits in a far dead end.
  if (def.n >= 21) place('fake', pick(deadEnds.filter((c) => c.d > solution.length * 0.4)), { revealed: false });
  // Flower ring portals come in a pair, one near, one far.
  if (def.n >= 29) {
    const a = pick(floors.filter((c) => c.d > 4 && c.d < solution.length * 0.5));
    const b = pick(floors.filter((c) => c.d > solution.length * 0.7));
    if (a && b) { place('portal', a, { twin: key(b.x, b.y) }); place('portal', b, { twin: key(a.x, a.y) }); }
  }
  // Floor traps from the garden's bias, off the first steps.
  const bias = THEMES[def.theme].trapBias;
  const floorTraps = ['thorn', 'mud', 'ice', 'spring', 'gust', 'snare'];
  for (let i = 0; i < def.traps; i++) {
    const id = bias[i % bias.length];
    if (!floorTraps.includes(id)) continue;
    place(id, pick(floors.filter((c) => c.d > 3)), { dir: Math.floor(rng() * 4), sprung: false });
  }
  // Treasures: gems scattered, a star seed deep, a clover for mercy.
  for (let i = 0; i < def.gems; i++) place('gem', pick(floors.filter((c) => c.d > 2)));
  if (def.n >= 5) place('seed', pick(deadEnds.length ? deadEnds : floors.filter((c) => c.d > 8)));
  if (def.n >= 9) place('clover', pick(floors.filter((c) => c.d > 5)));
  // Tools: shears where vines grow, lens and boots deeper in.
  if (def.n >= 17) place('shears', pick(floors.filter((c) => c.d > 3)));
  if (def.n >= 13) place('lens', pick(deadEnds.length ? deadEnds : floors.filter((c) => c.d > 6)));
  if (def.n >= 25) place('boots', pick(floors.filter((c) => c.d > 5)));
  // The keeper's letter: one sealed envelope in a far dead end of
  // every maze, off the true route so fetching it is a real detour
  // the wrong-turn counter would otherwise punish — now it pays.
  place('letter', pick(deadEnds.filter((c) => c.d > solution.length * 0.45)) ||
    pick(floors.filter((c) => c.d > solution.length * 0.6 && !onSolution.has(key(c.x, c.y)))));
  // The butterfly parade's cocoons: four tucked into dead ends and
  // quiet side paths, kinds rotating from the garden's own so the
  // parade behind Wren is never one colour. The wrong turns pay.
  for (let i = 0; i < PARADE.perMaze; i++) {
    const kind = (def.theme + i) % BUTTERFLIES.length;
    place('cocoon',
      pick(deadEnds.filter((c) => c.d > 3)) ||
      pick(floors.filter((c) => c.d > 3 && !onSolution.has(key(c.x, c.y)))) ||
      pick(floors.filter((c) => c.d > 2)),
      { kind });
  }

  // Bees patrol between two far-apart path cells by BFS route.
  const bees = [];
  for (let i = 0; i < def.bees; i++) {
    const a = pick(floors.filter((c) => c.d > solution.length * 0.35));
    const b = pick(floors.filter((c) => c.d > solution.length * 0.35));
    if (!a || !b) break;
    const route = bfsPath(maze, a.x, a.y, b.x, b.y, null);
    if (route && route.length > 6) bees.push({ route, t: rng() * route.length, dir: 1, speed: 1.6 + def.n * 0.02, x: a.x, y: a.y });
  }

  const check = verifyLevel(def, maze, placed);
  return { def, maze, start, exit, solution, placed, bees, par: check.par, verified: check,
    floorCount: floors.length };
}

// ---- the Maze Studio -----------------------------------------------------
// Wren's own canvas: a 25x15 hedge bed painted with 8 brushes.
// The studio opens on a real generated maze — gems, a bee, a vine
// and thorns already planted — so the first frame is a garden, not
// a blank grid. Every stroke is re-proven by the same BFS solver
// that proves the 48 campaign mazes: studioReport stamps the
// design SOLVABLE with its par, or SEALED, and counts the dead
// ends, gems and bees live. Only a solvable design playtests, and
// then it runs as a true level under every campaign rule. A share
// code packs grid, start, gate and plantings into one line.

export function newStudio(seed) {
  const def = { n: 49, theme: 0, name: 'Your Studio Maze',
    w: STUDIO.w, h: STUDIO.h, seed: seed || 121217, braid: 0.08,
    traps: 4, gems: 9, keys: 0, bees: 1 };
  const level = buildLevel(def);
  const studio = {
    w: STUDIO.w, h: STUDIO.h,
    grid: level.maze.grid.map((row) => row.slice()),
    start: { ...level.start }, exit: { ...level.exit },
    items: new Map(), brush: 'hedge', seed: def.seed, message: '',
  };
  for (const p of level.placed)
    if (['gem', 'vine', 'thorn'].includes(p.id))
      studio.items.set(key(p.x, p.y), p.id);
  for (const bee of level.bees)
    studio.items.set(key(Math.round(bee.x), Math.round(bee.y)), 'bee');
  return studio;
}

// One brush stroke. The border hedge is the garden wall and never
// paints; start and gate are unique and move; plantings sit only
// on path; growing a hedge or clearing a path lifts whatever was
// planted there. Returns true when the canvas changed.
export function studioPaint(studio, x, y) {
  if (x <= 0 || y <= 0 || x >= studio.w - 1 || y >= studio.h - 1) return false;
  const k = key(x, y), brush = studio.brush;
  const onStart = studio.start.x === x && studio.start.y === y;
  const onExit = studio.exit.x === x && studio.exit.y === y;
  if (brush === 'hedge') {
    if (onStart || onExit || studio.grid[y][x] === 1) return false;
    studio.grid[y][x] = 1; studio.items.delete(k); return true;
  }
  if (brush === 'path') {
    const had = studio.grid[y][x] === 1 || studio.items.has(k);
    studio.grid[y][x] = 0; studio.items.delete(k); return had;
  }
  if (brush === 'start' || brush === 'gate') {
    if (onStart || onExit) return false;
    studio.grid[y][x] = 0; studio.items.delete(k);
    if (brush === 'start') studio.start = { x, y }; else studio.exit = { x, y };
    return true;
  }
  // Plantings: gem, bee, vine, thorns — on open path only.
  if (onStart || onExit) return false;
  studio.grid[y][x] = 0;
  if (studio.items.get(k) === brush) return false;
  studio.items.set(k, brush);
  return true;
}

// The solver's verdict on the canvas, counted live: solvable or
// sealed, the par in true steps, dead ends, gems, bees, and the
// golden route itself for the studio to draw.
export function studioReport(studio) {
  const maze = { grid: studio.grid, w: studio.w, h: studio.h };
  const route = bfsPath(maze, studio.start.x, studio.start.y,
    studio.exit.x, studio.exit.y, null);
  let deadEnds = 0, floors = 0;
  for (let y = 1; y < studio.h - 1; y++)
    for (let x = 1; x < studio.w - 1; x++) {
      if (studio.grid[y][x] !== 0) continue;
      floors++;
      let n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (studio.grid[y + dy][x + dx] === 0) n++;
      if (n === 1) deadEnds++;
    }
  const count = (id) => [...studio.items.values()].filter((v) => v === id).length;
  return {
    solvable: !!route, route,
    par: route ? route.length - 1 : 0,
    deadEnds, floors,
    gems: count('gem'), bees: count('bee'),
    vines: count('vine'), thorns: count('thorn'),
  };
}

// A solvable canvas becomes a true level: plantings become items,
// each bee patrols to the furthest path cell the solver can
// reach, and the keeper hides her letter in a far dead end of
// your maze too, so the errand runs here as it does everywhere.
export function buildStudioLevel(studio) {
  const maze = { grid: studio.grid.map((row) => row.slice()),
    w: studio.w, h: studio.h };
  const def = { n: 49, theme: 0, name: 'Your Studio Maze',
    w: studio.w, h: studio.h, seed: studio.seed, braid: 0,
    traps: 0, gems: 0, keys: 0, bees: 0 };
  const solution = bfsPath(maze, studio.start.x, studio.start.y,
    studio.exit.x, studio.exit.y, null);
  const placed = [], bees = [];
  const dist = bfsDistances(maze, studio.start.x, studio.start.y, null);
  for (const [k, id] of studio.items) {
    const [x, y] = k.split(',').map(Number);
    if (id === 'bee') {
      let far = null, best = -1;
      for (const [ck, d] of dist) {
        const [cx, cy] = ck.split(',').map(Number);
        const dd = Math.abs(cx - x) + Math.abs(cy - y);
        if (dd > best && d > 4) { best = dd; far = [cx, cy]; }
      }
      const route = far && bfsPath(maze, x, y, far[0], far[1], null);
      if (route && route.length > 4)
        bees.push({ route, t: 0, dir: 1, speed: 1.7, x, y });
    } else if (id === 'vine') placed.push({ id, x, y, cut: false, phase: 0 });
    else if (id === 'thorn') placed.push({ id, x, y, dir: 0, sprung: false });
    else placed.push({ id, x, y });
  }
  // The keeper's letter, deep in your dead ends.
  let letterCell = null, letterDist = -1;
  for (let y = 1; y < studio.h - 1; y++)
    for (let x = 1; x < studio.w - 1; x++) {
      if (maze.grid[y][x] !== 0 || studio.items.has(key(x, y))) continue;
      let n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (maze.grid[y + dy][x + dx] === 0) n++;
      const d = dist.get(key(x, y)) || 0;
      if (n === 1 && d > letterDist) { letterDist = d; letterCell = { x, y }; }
    }
  if (letterCell) placed.push({ id: 'letter', ...letterCell });
  // Cocoons in your dead ends too: the parade hatches in a
  // player's maze exactly as it does in the campaign's.
  {
    const used = new Set(placed.map((p) => key(p.x, p.y)));
    const spots = [];
    for (let y = 1; y < studio.h - 1; y++)
      for (let x = 1; x < studio.w - 1; x++) {
        if (maze.grid[y][x] !== 0 || used.has(key(x, y)) ||
            studio.items.has(key(x, y))) continue;
        let n = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          if (maze.grid[y + dy][x + dx] === 0) n++;
        spots.push({ x, y, dead: n === 1, d: dist.get(key(x, y)) || 0 });
      }
    spots.sort((a, b) => (b.dead - a.dead) || (b.d - a.d));
    for (let i = 0; i < Math.min(PARADE.perMaze, spots.length); i++)
      placed.push({ id: 'cocoon', x: spots[i].x, y: spots[i].y,
        kind: i % BUTTERFLIES.length });
  }
  let floorCount = 0;
  for (const row of maze.grid) for (const c of row) if (c === 0) floorCount++;
  return { def, maze, start: { ...studio.start }, exit: { ...studio.exit },
    solution, placed, bees, par: solution ? solution.length - 1 : 0,
    verified: { ok: !!solution, problems: solution ? [] : ['sealed'] },
    floorCount };
}

// The share code: one line that packs the whole design — grid as
// run-length hedges, start, gate and every planting — so a maze
// can travel in a message and bloom again in a friend's studio.
const STUDIO_ITEM_CHARS = { gem: 'g', bee: 'b', vine: 'v', thorn: 't' };
export function studioCode(studio) {
  let bits = '';
  for (let y = 0; y < studio.h; y++)
    for (let x = 0; x < studio.w; x++) bits += studio.grid[y][x] ? '1' : '0';
  let packed = '';
  for (let i = 0; i < bits.length; i += 5)
    packed += parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2).toString(32);
  const pos = (p) => (p.y * studio.w + p.x).toString(36).padStart(2, '0');
  let plant = '';
  for (const [k, id] of studio.items) {
    const [x, y] = k.split(',').map(Number);
    plant += STUDIO_ITEM_CHARS[id] + pos({ x, y });
  }
  return 'BLOOM-' + packed + '-' + pos(studio.start) + pos(studio.exit) +
    (plant ? '-' + plant : '');
}

export function studioFromCode(code) {
  const m = /^BLOOM-([0-9a-v]+)-([0-9a-z]{4})(?:-([gbvt][0-9a-z]{2}(?:[gbvt][0-9a-z]{2})*))?$/
    .exec(String(code || '').trim());
  if (!m) return null;
  const studio = { w: STUDIO.w, h: STUDIO.h, grid: [], items: new Map(),
    brush: 'hedge', seed: 121217, message: '' };
  let bits = '';
  for (const ch of m[1]) bits += parseInt(ch, 32).toString(2).padStart(5, '0');
  if (bits.length < studio.w * studio.h) return null;
  for (let y = 0; y < studio.h; y++) {
    const row = [];
    for (let x = 0; x < studio.w; x++)
      row.push(bits[y * studio.w + x] === '1' ? 1 : 0);
    studio.grid.push(row);
  }
  const unpos = (s) => {
    const n = parseInt(s, 36);
    return { x: n % studio.w, y: Math.floor(n / studio.w) };
  };
  studio.start = unpos(m[2].slice(0, 2));
  studio.exit = unpos(m[2].slice(2, 4));
  const byChar = { g: 'gem', b: 'bee', v: 'vine', t: 'thorn' };
  if (m[3])
    for (let i = 0; i < m[3].length; i += 3) {
      const p = unpos(m[3].slice(i + 1, i + 3));
      studio.items.set(key(p.x, p.y), byChar[m[3][i]]);
    }
  return studio;
}

export function newRun(level, mode) {
  const run = {
    level, mode,
    px: level.start.x, py: level.start.y,
    cellX: level.start.x, cellY: level.start.y,
    dirX: 1, dirY: 0, moving: false, walkPhase: 0,
    time: 0, steps: 0, penalty: 0,
    keys: 0, gems: 0, seeds: 0, clovers: 0,
    gemsTotal: level.placed.filter((p) => p.id === 'gem').length,
    keysTotal: level.placed.filter((p) => p.id === 'key').length,
    explored: new Set(), pathTrail: [],
    // The bloom chain: cells flowered, the live chain, its best and
    // the points it has banked; popups float off milestone cells.
    bloomed: new Set(), bloomChain: 0, bestChain: 0, bloomPoints: 0, popups: [],
    items: new Map(level.placed.map((p) => [key(p.x, p.y), { ...p }])),
    bees: level.bees.map((b) => ({ ...b })),
    // The active toolkit: charges carried from the first maze
    // (TOOLS.start), refilled by pickups; bootsPace is the permanent
    // +40% the boots pickup still grants. toolUses counts every
    // snip, ping and dash for the finish card.
    tools: Object.fromEntries(TOOLS.map((tool) => [tool.id, tool.start])),
    bootsPace: false,
    toolUses: { shears: 0, lens: 0, boots: 0 },
    toolFx: [], cutCells: new Set(),
    stun: 0, snare: 0, slide: null, dash: 0, portalCooldown: 0,
    message: '', messageT: 0, finished: false, stars: 0,
    clickPath: [], hurtFlash: 0,
    rival: null, raceWon: null, raceGapSteps: 0,
    king: null, kingCatches: 0, kingEscaped: false,
    // Your Ghost: this run recorded cell by cell against the clock
    // (record), and the saved best run replaying beside Wren (ghost)
    // once main.js attaches it. ghostBeaten/ghostDeltaSec are the
    // finish verdict, counted in seconds either way.
    record: [[0, level.start.x, level.start.y]],
    ghost: null, ghostBeaten: null, ghostDeltaSec: 0,
    finale: level.def.n % 8 === 0,
    // The living hedge: a forecast shift (amber, seconds ahead), the
    // cells it has opened or grown, and the leaf-burst it leaves.
    shift: null, shiftCount: 0, nextShiftAt: HEDGE_SHIFT.period,
    shiftedOpen: new Set(), shiftedGrown: new Set(), shiftFx: null,
    // The turning year: the garden's own season first, then one turn
    // every SEASON_PERIOD seconds of run time. seasonIdx is derived
    // from the clock (see seasonOf), seasonTurns counts the turns
    // the run has lived through.
    seasonStartIdx: GARDEN_SEASON[level.def.theme], seasonTurns: 0,
    // The weather over the year: a front every WEATHER_PERIOD
    // seconds from the garden's opening sky. weatherPoints banks
    // the sunshower's double treasure points, rainbowCharted the
    // cells a rainbow has inked, finishedWeather the sky Wren came
    // home under (a rainbow finish floors the stars).
    weatherStartIdx: GARDEN_WEATHER[level.def.theme], weatherTurns: 0,
    weatherPoints: 0, rainbowCharted: 0, finishedWeather: null,
    // The garden festival: wrong turns into dead ends (each crossed
    // in red on the atlas) and hurts — stings, thorns, trick gates,
    // the King's grab — counted against the Clean Run medal; the
    // medals already banked beside the stars (medalBank, attached
    // by main.js), the ones this run has earned, their festival
    // points, and the banner the newest one raises over the maze.
    wrongTurns: 0, deadSeen: new Set(), hurts: 0,
    medalBank: [], medalsEarned: [], medalPoints: 0, medalToast: null,
    // The festival market: the gem purse and wares owned, attached
    // from saved progress by main.js (attachMarket). shield eats
    // bee stings, chainSaver holds the bloom chain through one
    // backtrack, pipBell quickens the scout; the packs have
    // already fattened the tool charges above by then.
    purse: 0, wares: {}, shield: 0, chainSaver: 0, pipBell: false,
    purseBanked: 0,
    // The keeper's letter for this garden: the envelope waiting in
    // the maze, carried once found, delivered at the golden gate.
    // letterBank is the letters already delivered in earlier runs,
    // attached by main.js; letterNew marks a first delivery.
    letter: LETTERS[level.def.theme], letterCarried: false,
    letterDelivered: false, letterNew: false, letterPoints: 0,
    letterBank: [],
    // The butterfly parade: cocoons waiting in the dead ends, the
    // freed wings trailing Wren, their points and the cells they
    // have pollinated into bloom. butterflyBank is the kinds
    // already gathered in earlier runs, attached by main.js.
    cocoonsTotal: level.placed.filter((p) => p.id === 'cocoon').length,
    butterflies: [], butterflyPoints: 0, pollinated: 0,
    pollinateT: PARADE.pollinateEvery, butterflyBank: [],
    // Pip the robin scout, starting on Wren's shoulder at the arch.
    pip: {
      x: level.start.x, y: level.start.y - 0.9, dirX: 1, wingPhase: 0,
      state: 'scout', target: null, perchT: 0,
      finds: 0, charted: 0, points: 0, foundKeys: new Set(), trail: [],
      trailT: 0,
    },
  };
  // The last maze is the Hedge King's: he hunts instead of racing.
  if (level.def.n === LEVELS.length && (mode === 'campaign' || mode === 'rival')) {
    run.king = {
      def: HEDGE_KING,
      x: level.start.x, y: level.start.y, dirX: 1, walkPhase: 0,
      route: [], t: 0, replanIn: 0,
      wakeAt: HEDGE_KING.headStart, stun: 0, trail: [],
    };
  }
  // Rival Race — and every garden's finale, even in the campaign:
  // the garden's keeper runs the true route beside Wren. Pace is set
  // off par so a clean, curious run can win and a dawdling one cannot;
  // later keepers run quicker (see RIVALS in data-world). The King's
  // maze has no keeper race; the chase replaces it.
  if (!run.king && (mode === 'rival' || (mode === 'campaign' && run.finale))) {
    const def = RIVALS[level.def.theme];
    const route = level.solution;
    run.rival = {
      def, route, t: 0,
      x: level.start.x, y: level.start.y, dirX: 1, walkPhase: 0,
      pace: (route.length / Math.max(1, level.par * 0.42 * 1.08)) * def.pace,
      finished: false, finishedAt: 0, lastCell: 0,
    };
  }
  explore(run, run.cellX, run.cellY);
  bloomStep(run, run.cellX, run.cellY, null); // the start cell blooms first
  return run;
}

// ---- the four seasons turn ----------------------------------------------
// The year turns over every maze: spring, summer, autumn, winter,
// one every SEASON_PERIOD seconds from the garden's own season. The
// season is a rule, not a re-skin — spring holds the bloom chain
// through a backtrack and pays double bloom points, summer quickens
// Wren (+15%) and the guard bees (+30%), autumn leaves chart the map
// from further off, winter freezes the ponds walkable, slows the
// bees to half pace and puts the shifting hedge to sleep. Derived
// from the run clock, so staging and the self-test read the same sky.

export function seasonOf(run) {
  const turns = Math.floor(run.time / SEASON_PERIOD);
  return SEASONS[(run.seasonStartIdx + turns) % SEASONS.length];
}

export function seasonLeft(run) {
  return SEASON_PERIOD - (run.time % SEASON_PERIOD);
}

export function nextSeason(run) {
  const turns = Math.floor(run.time / SEASON_PERIOD);
  return SEASONS[(run.seasonStartIdx + turns + 1) % SEASONS.length];
}

// ---- the weather rolls over --------------------------------------------
// Sunshower, rain, rainbow, breeze — one front every WEATHER_PERIOD
// seconds from the garden's opening sky, derived from the run clock
// like the seasons. Each front is a rule: a sunshower pays double
// points for treasures gathered under it (banked in weatherPoints),
// rain grounds the guard bees slow and stingless, a rainbow arcs to
// the most useful unfound treasure and inks the chart around it
// (applyRainbow, counted in rainbowCharted), and a breeze carries
// Pip half again as fast and quickens Wren's boots by a tenth.

export function weatherOf(run) {
  const turns = Math.floor(run.time / WEATHER_PERIOD);
  return WEATHERS[(run.weatherStartIdx + turns) % WEATHERS.length];
}

export function weatherLeft(run) {
  return WEATHER_PERIOD - (run.time % WEATHER_PERIOD);
}

export function nextWeather(run) {
  const turns = Math.floor(run.time / WEATHER_PERIOD);
  return WEATHERS[(run.weatherStartIdx + turns + 1) % WEATHERS.length];
}

// Where the rainbow lands: the most useful thing still unfound —
// brass key, star seed, sun gem, clover heart — else the golden
// gate itself. The arc, the sparkle and the charting all read this.
export function rainbowTarget(run) {
  // Unexplored treasure first: the arc is worth most where the
  // chart is still blank.
  for (const unexploredOnly of [true, false]) {
    for (const id of ['key', 'seed', 'gem', 'clover']) {
      let best = null, bestD = Infinity;
      for (const item of run.items.values()) {
        if (item.id !== id) continue;
        if (unexploredOnly && run.explored.has(key(item.x, item.y))) continue;
        const d = Math.hypot(item.x - run.cellX, item.y - run.cellY);
        if (d < bestD) { bestD = d; best = item; }
      }
      if (best) return { x: best.x, y: best.y, id };
    }
  }
  return { x: run.level.exit.x, y: run.level.exit.y, id: 'exit' };
}

// The rainbow inks the atlas around its foot: a ring of charted
// cells where the treasure waits, counted like Pip's charting.
export function applyRainbow(run) {
  const target = rainbowTarget(run);
  let charted = 0;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 2) continue;
      const x = target.x + dx, y = target.y + dy;
      if (x < 0 || y < 0 || x >= run.level.maze.w || y >= run.level.maze.h) continue;
      const k = key(x, y);
      if (!run.explored.has(k)) { run.explored.add(k); charted++; }
    }
  run.rainbowCharted += charted;
  run.popups.push({ x: target.x, y: target.y, text: 'RAINBOW!', at: run.time });
  return charted;
}

// ---- Pip the robin scout ----------------------------------------------
// Wren's companion: Pip flies over the hedges to the most useful
// thing she has not found yet — brass key first, then the bridge
// switch, star seed, tools, sun gems, and the golden gate last —
// charting the atlas in a ring around his flight as he goes. He
// perches on the find, chirps, banks the find, then flutters back
// to Wren's shoulder and takes the next errand. He keeps scouting
// while she is stunned or snared, and meets her at the gate at the
// finish. Finds and charted cells are counted beside the clock.

const PIP_WANTS = [
  ['key', 'BRASS KEY'], ['switch', 'BRIDGE SWITCH'], ['letter', "KEEPER'S LETTER"],
  ['cocoon', 'BUTTERFLY COCOON'], ['seed', 'STAR SEED'],
  ['shears', 'HEDGE SHEARS'], ['lens', 'MAP LENS'], ['boots', 'SWIFT BOOTS'],
  ['gem', 'SUN GEM'], ['clover', 'CLOVER HEART'],
];

function pipPickTarget(run) {
  const pip = run.pip;
  for (const [id, label] of PIP_WANTS) {
    let best = null, bestD = Infinity;
    for (const item of run.items.values()) {
      if (item.id !== id || pip.foundKeys.has(key(item.x, item.y))) continue;
      const d = Math.hypot(item.x - pip.x, item.y - pip.y);
      if (d < bestD) { bestD = d; best = item; }
    }
    if (best) return { x: best.x, y: best.y, id, label };
  }
  if (!pip.foundKeys.has(key(run.level.exit.x, run.level.exit.y)))
    return { x: run.level.exit.x, y: run.level.exit.y, id: 'exit', label: 'GOLDEN GATE' };
  return null;
}

function pipChart(run) {
  const pip = run.pip;
  const cx = Math.round(pip.x), cy = Math.round(pip.y);
  for (let dy = -PIP.chartRadius; dy <= PIP.chartRadius; dy++)
    for (let dx = -PIP.chartRadius; dx <= PIP.chartRadius; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > PIP.chartRadius) continue;
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= run.level.maze.w || y >= run.level.maze.h) continue;
      const k = key(x, y);
      if (!run.explored.has(k)) { run.explored.add(k); pip.charted++; }
    }
}

export function updatePip(run, dt, events) {
  const pip = run.pip;
  if (!pip) return;
  pip.wingPhase += dt * (pip.state === 'perch' ? 2 : 16);
  pipChart(run);
  pip.trailT -= dt;
  if (pip.trailT <= 0) {
    pip.trailT = 0.14;
    pip.trail.push([pip.x, pip.y]);
    if (pip.trail.length > 34) pip.trail.shift();
  }
  const flyTo = (tx, ty) => {
    const dx = tx - pip.x, dy = ty - pip.y;
    const d = Math.hypot(dx, dy);
    // A breeze carries the scout half again as fast over the
    // hedges; the market bell on his leg quickens him always.
    const step = PIP.speed * (weatherOf(run).id === 'breeze' ? 1.5 : 1) *
      (run.pipBell ? 1.35 : 1) * dt;
    if (d <= Math.max(step, 0.08)) { pip.x = tx; pip.y = ty; return true; }
    pip.x += (dx / d) * step;
    pip.y += (dy / d) * step;
    if (Math.abs(dx) > 0.05) pip.dirX = Math.sign(dx);
    return false;
  };
  if (pip.state === 'perch') {
    pip.perchT -= dt;
    if (pip.perchT <= 0) pip.state = 'return';
    return;
  }
  if (pip.state === 'return') {
    if (flyTo(run.px, run.py - 0.9)) {
      pip.target = pipPickTarget(run);
      pip.state = pip.target ? 'scout' : 'perch';
      pip.perchT = PIP.perchSeconds;
    }
    return;
  }
  // Scout: keep the errand fresh — if Wren collected the target (or
  // the hedge shifted under it), pick the next most useful thing.
  if (!pip.target) pip.target = pipPickTarget(run);
  if (!pip.target) { pip.state = 'return'; return; }
  const item = run.items.get(key(pip.target.x, pip.target.y));
  if (pip.target.id !== 'exit' && (!item || item.id !== pip.target.id)) {
    pip.target = pipPickTarget(run);
    if (!pip.target) { pip.state = 'return'; return; }
  }
  if (flyTo(pip.target.x, pip.target.y - 0.55)) {
    pip.foundKeys.add(key(pip.target.x, pip.target.y));
    pip.finds++;
    pip.points += PIP.findPoints;
    run.popups.push({ x: pip.target.x, y: pip.target.y, text: 'PIP FOUND IT!', at: run.time });
    if (events) events.push('chirp');
    pip.target = null;
    pip.state = 'perch';
    pip.perchT = PIP.perchSeconds;
  }
}

// What Pip is doing, for the panel chip: the errand and how many
// steps Wren is from it by the true paths.
export function pipReport(run) {
  const pip = run.pip;
  if (!pip) return null;
  if (run.finished) return { verb: 'HOME!', label: 'GOLDEN GATE', steps: 0 };
  if (pip.state === 'perch') return { verb: 'FOUND IT!', label: 'PERCHED · CHIRPING', steps: null };
  if (pip.state === 'return' || !pip.target)
    return { verb: 'RETURNING', label: 'TO YOUR SHOULDER', steps: null };
  const dist = bfsDistances(run.level.maze, run.cellX, run.cellY, null);
  const d = dist.get(key(pip.target.x, pip.target.y));
  return { verb: 'SCOUTING', label: pip.target.label, steps: d == null ? null : d };
}

// ---- the bloom chain ---------------------------------------------------
// The garden flowers where Wren walks: a path cell stepped on for the
// first time blooms and lengthens the chain, scoring base × chain;
// stepping back onto bloomed ground breaks the chain to zero, so the
// brave route through new garden outscores pacing a safe corridor.
// Bloom percent is bloomed cells over every path cell in the maze.

export function bloomStep(run, x, y, events) {
  const { grid, w, h } = run.level.maze;
  if (x < 0 || y < 0 || x >= w || y >= h || grid[y][x] === 1) return;
  const k = key(x, y);
  const spring = seasonOf(run).id === 'spring';
  // Spring forgives: backtracking over bloomed ground holds the
  // chain instead of breaking it, and every new cell pays double.
  if (run.bloomed.has(k)) {
    if (!spring && run.bloomChain > 0) {
      // The market ribbon holds the chain through one backtrack.
      if (run.chainSaver > 0) {
        run.chainSaver--;
        run.popups.push({ x, y, text: '❀ CHAIN SAVED!', at: run.time });
        if (events) events.push('bloom');
      } else run.bloomChain = 0;
    }
    return;
  }
  run.bloomed.add(k);
  run.bloomChain++;
  if (run.bloomChain > run.bestChain) run.bestChain = run.bloomChain;
  run.bloomPoints += BLOOM.base * Math.min(run.bloomChain, BLOOM.chainCap) * (spring ? 2 : 1);
  if (BLOOM.milestones.includes(run.bloomChain)) {
    run.popups.push({ x, y, text: '✿ CHAIN ×' + run.bloomChain, at: run.time });
    if (events) events.push('bloom');
  }
}

export function bloomPercent(run) {
  const total = Math.max(1, run.level.floorCount || 1);
  return Math.min(100, Math.round((run.bloomed.size / total) * 100));
}

// ---- the garden festival medals -----------------------------------------
// Twelve honours for the ways a run can be run well. Live medals
// land the moment the deed is done — the chain grown long, the
// atlas charted wide, Pip's fourth find, all three tools fired —
// and gate medals land at the finish: ghost beaten, keeper raced,
// King outrun, rainbow home, a clean run. Each new medal pays
// festival points and raises a banner; banked medals (attached
// from saved progress) never re-earn, so the atlas fills two to a
// garden until the whole festival is Wren's.

export function attachMedals(run, bank) {
  run.medalBank = Array.isArray(bank) ? bank.slice() : [];
  return run;
}

export function medalProgress(run, def) {
  const toolsFired = Object.values(run.toolUses).filter((n) => n > 0).length;
  const now = {
    'first-bloom': bloomPercent(run),
    'chain-dancer': run.bestChain,
    'bloom-master': bloomPercent(run),
    'atlas-hand': mapPercent(run),
    'gem-keeper': run.gems,
    'pip-friend': run.pip ? run.pip.finds : 0,
    'toolsmith': toolsFired,
    'ghost-beater': run.finished && run.ghostBeaten ? 1 : 0,
    'keeper-racer': run.finished && run.raceWon ? 1 : 0,
    'king-outrunner': run.finished && run.king && run.kingCatches === 0 ? 1 : 0,
    'rainbow-home': run.finished && run.finishedWeather === 'rainbow' ? 1 : 0,
    'clean-run': run.finished && run.hurts === 0 ? 1 : 0,
  }[def.id] || 0;
  const goal = def.id === 'gem-keeper' ? Math.max(1, run.gemsTotal) : def.goal;
  return { now, goal, done: now >= goal, frac: Math.max(0, Math.min(1, now / goal)) };
}

// Award every medal whose deed is done and not yet banked. Returns
// the newly earned definitions; the newest raises the banner.
export function checkMedals(run, events) {
  const fresh = [];
  for (const def of MEDALS) {
    if (run.medalBank.includes(def.id) || run.medalsEarned.includes(def.id)) continue;
    if (!medalProgress(run, def).done) continue;
    run.medalsEarned.push(def.id);
    run.medalPoints += MEDAL_POINTS;
    run.medalToast = { id: def.id, at: run.time };
    say(run, 'Medal earned — ' + def.name + '! +' + MEDAL_POINTS);
    if (events) events.push('medal');
    fresh.push(def);
  }
  return fresh;
}

// Medals banked plus this run's, of the festival's twelve.
export function medalCount(run) {
  return Math.min(MEDALS.length, run.medalBank.length + run.medalsEarned.length);
}

// The nearest unearned medal, for the panel's festival line.
export function nextMedal(run) {
  let best = null;
  for (const def of MEDALS) {
    if (run.medalBank.includes(def.id) || run.medalsEarned.includes(def.id)) continue;
    const prog = medalProgress(run, def);
    if (!best || prog.frac > best.prog.frac) best = { def, prog };
  }
  return best;
}

// ---- the festival market --------------------------------------------------
// Sun gems are money now: every gem gathered banks into the purse
// at the golden gate (main.js pays it on the win), and the purse
// buys wares on the market strip under the Grand Atlas. A ware is
// a rule, not a sticker — the shield eats a sting whole, the
// packs fatten the pouch Wren starts every maze with, the bell
// carries Pip quicker over the hedges, the ribbon holds the bloom
// chain through the first backtrack that would break it.

export function wareOwned(prog, id) {
  return (prog && prog.wares && prog.wares[id]) || 0;
}

// Buy one ware into saved progress. Refuses — purse untouched —
// when the purse is short or the ware is already at its cap.
export function buyWare(prog, id) {
  const def = WARES.find((w) => w.id === id);
  if (!def || !prog) return false;
  if (!prog.wares) prog.wares = {};
  if (wareOwned(prog, id) >= def.max) return false;
  if ((prog.purse || 0) < def.cost) return false;
  prog.purse -= def.cost;
  prog.wares[id] = wareOwned(prog, id) + 1;
  return true;
}

// Wares owned of the market's six, for the atlas and finish card.
export function wareCount(prog) {
  return WARES.filter((w) => wareOwned(prog, w.id) > 0).length;
}

// Attach the purse and wares to a fresh run and let them act:
// packs add their charges to the pouch, shields ride along to
// eat stings, the ribbon arms its one chain save, the bell
// quickens Pip from the first errand.
export function attachMarket(run, prog) {
  run.purse = (prog && prog.purse) || 0;
  run.wares = { ...((prog && prog.wares) || {}) };
  run.tools.shears += 2 * wareOwned(prog, 'shears-pack');
  run.tools.lens += 2 * wareOwned(prog, 'lens-pack');
  run.tools.boots += 2 * wareOwned(prog, 'boots-pack');
  run.shield = wareOwned(prog, 'honey-shield');
  run.chainSaver = wareOwned(prog, 'chain-ribbon') > 0 ? 1 : 0;
  run.pipBell = wareOwned(prog, 'pip-bell') > 0;
  return run;
}

// ---- the keeper letters ---------------------------------------------------
// The story thread: every keeper has lost a sealed letter deep in
// her garden, one envelope in a far dead end of every maze. Fetch
// it and carry it home to the golden gate and it is delivered —
// festival points, a gold stamp on her atlas row, her thanks on
// the finish card, and a two-star floor for the errand run well.
// The quest chip counts the steps to the envelope, then home.

export function attachLetters(run, bank) {
  run.letterBank = Array.isArray(bank) ? bank.slice() : [];
  return run;
}

// Letters delivered of the six, this run's included.
export function letterCount(run) {
  const bank = new Set(run.letterBank || []);
  if (run.letterDelivered && run.letter) bank.add(run.letter.id);
  return LETTERS.filter((l) => bank.has(l.id)).length;
}

// The errand, for the quest chip: whose letter, which leg of the
// journey, and how many true-path steps it still takes.
export function letterReport(run) {
  if (!run.letter) return null;
  const dist = bfsDistances(run.level.maze, run.cellX, run.cellY, null);
  if (run.letterDelivered)
    return { def: run.letter, stage: 'delivered', steps: 0 };
  if (run.letterCarried) {
    const d = dist.get(key(run.level.exit.x, run.level.exit.y));
    return { def: run.letter, stage: 'carry', steps: d == null ? null : d };
  }
  for (const item of run.items.values()) {
    if (item.id !== 'letter') continue;
    const d = dist.get(key(item.x, item.y));
    return { def: run.letter, stage: 'find', x: item.x, y: item.y,
      steps: d == null ? null : d };
  }
  return { def: run.letter, stage: 'find', steps: null };
}

// ---- the butterfly parade ---------------------------------------------
// Four cocoons wait in the dead ends of every maze. Touch one and
// it hatches: the butterfly joins Wren's parade, fluttering behind
// her along the route she has walked, and every pollination beat
// each freed wing blooms and charts a nearby path cell she never
// stepped on — the garden flowering from the air as well as from
// her boots. Festival points per wing, all four freed floors the
// finish at two stars, and kinds bank beside the stars.

export function attachButterflies(run, bank) {
  run.butterflyBank = Array.isArray(bank) ? bank.slice() : [];
  return run;
}

// Hatch one cocoon into the parade. Returns the butterfly, or
// null when the cell held no cocoon.
export function freeButterfly(run, x, y, events) {
  const item = run.items.get(key(x, y));
  if (!item || item.id !== 'cocoon') return null;
  run.items.delete(key(x, y));
  const kind = BUTTERFLIES[item.kind % BUTTERFLIES.length];
  const wing = {
    kind: item.kind % BUTTERFLIES.length, def: kind,
    x, y, phase: run.butterflies.length * 1.7,
    bornAt: run.time,
  };
  run.butterflies.push(wing);
  run.butterflyPoints += PARADE.points;
  const freed = run.butterflies.length, total = run.cocoonsTotal;
  run.popups.push({ x, y,
    text: freed >= total ? 'PARADE COMPLETE!' : kind.name.toUpperCase() + ' FREED! ' + freed + '/' + total,
    at: run.time });
  say(run, kind.name + ' freed — ' + freed + ' of ' + total +
    ' in the parade! +' + PARADE.points);
  if (events) events.push('flutter');
  return wing;
}

// Kinds gathered of the six, this run's wings included.
export function butterflyKindCount(run) {
  const bank = new Set(run.butterflyBank || []);
  for (const wing of run.butterflies)
    bank.add(BUTTERFLIES[wing.kind].id);
  return BUTTERFLIES.filter((b) => bank.has(b.id)).length;
}

// The parade in flight: each wing flutters toward a point a few
// steps back along Wren's walked ribbon, bobbing over the paths,
// and on the pollination beat blooms the nearest unbloomed path
// cell within reach — charted and flowered without her boots.
export function updateButterflies(run, dt, events) {
  if (!run.butterflies.length) return;
  const trail = run.pathTrail;
  run.butterflies.forEach((wing, i) => {
    const back = trail[Math.max(0, trail.length - 1 - (i + 1) * 3)] ||
      [run.cellX, run.cellY];
    const sway = Math.sin(run.time * 2.4 + wing.phase) * 0.42;
    const tx = back[0] + sway, ty = back[1] - 1.05 +
      Math.cos(run.time * 3.1 + wing.phase) * 0.22;
    const dx = tx - wing.x, dy = ty - wing.y;
    const d = Math.hypot(dx, dy);
    const step = Math.min(d, (2.6 + d * 1.4) * dt);
    if (d > 0.01) { wing.x += (dx / d) * step; wing.y += (dy / d) * step; }
    wing.dirX = Math.abs(dx) > 0.05 ? Math.sign(dx) : (wing.dirX || 1);
  });
  if (run.finished) return;
  run.pollinateT -= dt;
  if (run.pollinateT > 0) return;
  run.pollinateT = PARADE.pollinateEvery;
  const { grid, w, h } = run.level.maze;
  for (const wing of run.butterflies) {
    let best = null, bestD = Infinity;
    const cx = Math.round(wing.x), cy = Math.round(wing.y);
    for (let dy = -PARADE.pollinateRadius; dy <= PARADE.pollinateRadius; dy++)
      for (let dx = -PARADE.pollinateRadius; dx <= PARADE.pollinateRadius; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= w || y >= h || grid[y][x] === 1) continue;
        if (run.bloomed.has(key(x, y))) continue;
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < bestD) { bestD = d; best = [x, y]; }
      }
    if (best) {
      run.bloomed.add(key(best[0], best[1]));
      run.explored.add(key(best[0], best[1]));
      run.pollinated++;
      run.popups.push({ x: best[0], y: best[1], text: '✿', at: run.time });
      if (events) events.push('pollinate');
    }
  }
}

// Rival progress for the race bars: fraction home and steps left.
export function rivalProgress(run) {
  if (!run.rival) return null;
  const total = Math.max(1, run.rival.route.length - 1);
  return {
    frac: Math.min(1, run.rival.t / total),
    stepsLeft: Math.max(0, Math.ceil(total - run.rival.t)),
    finished: run.rival.finished,
  };
}

// ---- the Hedge King hunts ----------------------------------------------
// In the last maze the hedge itself gives chase: the King replans a
// BFS route to Wren's cell twice a second (gates are his own hedges,
// they never bar him) and runs it just under her pace. The panel
// counts the steps he is
// behind her, live. A catch costs 10 seconds; then he stomps back
// to his throne at the start and sulks, stunned, while she runs on.

export function kingDistance(run) {
  if (!run.king) return null;
  const dist = bfsDistances(run.level.maze,
    Math.round(run.king.x), Math.round(run.king.y), null);
  const d = dist.get(key(run.cellX, run.cellY));
  return d == null ? 99 : d;
}

// The chase counted both ways (gen 37): steps the King is behind
// Wren, and each runner's BFS steps to the golden gate, so the
// panel can race them head to head like a rival run.
export function kingReport(run) {
  if (!run.king) return null;
  const fromGate = bfsDistances(run.level.maze,
    run.level.exit.x, run.level.exit.y, null);
  const wrenToGate = run.finished ? 0
    : (fromGate.get(key(run.cellX, run.cellY)) ?? 99);
  const kingToGate = fromGate.get(
    key(Math.round(run.king.x), Math.round(run.king.y))) ?? 99;
  return { behind: kingDistance(run), wrenToGate, kingToGate };
}

function updateKing(run, dt, events) {
  const king = run.king;
  if (!king || run.finished) return;
  if (king.stun > 0) { king.stun -= dt; return; }
  if (run.time < king.wakeAt) return; // Wren's head start
  king.replanIn -= dt;
  if (king.replanIn <= 0 || king.route.length < 2) {
    king.replanIn = 0.5;
    const route = bfsPath(run.level.maze,
      Math.round(king.x), Math.round(king.y), run.cellX, run.cellY, null);
    if (route && route.length > 1) { king.route = route; king.t = 0; }
  }
  if (king.route.length > 1) {
    king.t += king.def.pace * dt;
    king.walkPhase += dt * king.def.pace * 2.2;
    const total = king.route.length - 1;
    if (king.t > total) king.t = total;
    const i = Math.floor(king.t), f = king.t - i;
    const a = king.route[i], b = king.route[Math.min(i + 1, total)];
    king.x = a[0] + (b[0] - a[0]) * f;
    king.y = a[1] + (b[1] - a[1]) * f;
    if (b[0] !== a[0]) king.dirX = Math.sign(b[0] - a[0]);
    const cell = [Math.round(king.x), Math.round(king.y)];
    const last = king.trail[king.trail.length - 1];
    if (!last || last[0] !== cell[0] || last[1] !== cell[1]) {
      king.trail.push(cell);
      if (king.trail.length > 220) king.trail.shift();
    }
  }
  // The catch: close enough to grab her watering can.
  if (Math.hypot(king.x - run.px, king.y - run.py) < 0.6) {
    run.kingCatches++;
    run.hurts++;
    run.penalty += king.def.catchPenalty;
    run.hurtFlash = 0.6;
    run.stun = Math.max(run.stun, 0.8);
    say(run, 'The Hedge King catches you! +' + king.def.catchPenalty + 's — back to his throne he stomps.');
    events.push('sting');
    king.x = run.level.start.x; king.y = run.level.start.y;
    king.route = []; king.t = 0; king.trail = [];
    king.stun = king.def.stunAfterCatch;
    king.wakeAt = run.time + king.def.stunAfterCatch;
  }
}

// ---- the living hedge shifts -------------------------------------------
// Every HEDGE_SHIFT.period seconds the maze rewrites one cell: a wall
// opens into a flower arch, or a path grows shut with fresh hedge.
// The cell is forecast in amber HEDGE_SHIFT.forecast seconds ahead so
// the player can race it or route around it. A grow is only allowed
// where the solver proves the gate, the keeper's route home, every
// key, switch and treasure stay reachable — the hedge is alive, not
// unfair. The atlas redraws from the same grid, so the charted map
// changes under the player's feet and the compass recounts at once.

function shiftSafe(run, kind, x, y) {
  const { maze, start, exit } = run.level;
  const { grid, w, h } = maze;
  if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return false;
  const nearCharted = run.explored.has(key(x, y)) ||
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => run.explored.has(key(x + dx, y + dy)));
  if (!nearCharted) return false; // the shift must be seen to matter
  if (kind === 'open') {
    if (grid[y][x] !== 1) return false;
    let floors = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (grid[y + dy][x + dx] === 0) floors++;
    return floors >= 2; // a real new connection, not a dead pocket
  }
  // grow: a path cell closes — never under anyone, never on an item,
  // never on a bee patrol, never where Wren has already walked.
  if (grid[y][x] !== 0) return false;
  if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) return false;
  if (x === run.cellX && y === run.cellY) return false;
  if (run.rival && x === Math.round(run.rival.x) && y === Math.round(run.rival.y)) return false;
  if (run.king && x === Math.round(run.king.x) && y === Math.round(run.king.y)) return false;
  if (run.items.has(key(x, y))) return false;
  if (run.pathTrail.some(([tx, ty]) => tx === x && ty === y)) return false;
  if (run.bees.some((bee) => bee.route.some(([bx, by]) => bx === x && by === y))) return false;
  const blocked = new Set([key(x, y)]);
  const reach = bfsDistances(maze, run.cellX, run.cellY, blocked);
  if (!reach.has(key(exit.x, exit.y))) return false;
  for (const item of run.items.values())
    if (!reach.has(key(item.x, item.y))) return false;
  if (run.rival && !run.rival.finished) {
    const keeperReach = bfsDistances(maze, Math.round(run.rival.x), Math.round(run.rival.y), blocked);
    if (!keeperReach.has(key(exit.x, exit.y))) return false;
  }
  if (run.king) {
    // The chase must stay a chase: the King can still reach Wren.
    const kingReach = bfsDistances(maze, Math.round(run.king.x), Math.round(run.king.y), blocked);
    if (!kingReach.has(key(run.cellX, run.cellY))) return false;
  }
  return true;
}

// Pick the next shift cell and arm its forecast. Kinds alternate —
// first a gift opening, then a closing — so the maze breathes both
// ways. Returns the forecast, or null if no safe cell exists.
export function planShift(run, executeAt) {
  const { grid, w, h } = run.level.maze;
  const kind = run.shiftCount % 2 === 0 ? 'open' : 'grow';
  const rng = makeRng((run.level.def.seed ^ (run.shiftCount + 1) * 2654435761) >>> 0);
  const cells = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) cells.push([x, y]);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  for (const [x, y] of cells) {
    if (shiftSafe(run, kind, x, y)) {
      run.shift = { kind, x, y, executeAt };
      return run.shift;
    }
  }
  run.shift = null;
  return null;
}

function executeShift(run, events) {
  const shift = run.shift;
  run.shift = null;
  run.nextShiftAt = run.time + HEDGE_SHIFT.period;
  if (!shift) return;
  // Re-check at the moment of the shift: if Wren is standing where
  // the hedge wanted to grow, it shivers and settles instead.
  if (!shiftSafe(run, shift.kind, shift.x, shift.y)) {
    say(run, 'The hedge shivers… and settles.');
    events.push('shift');
    return;
  }
  const { grid } = run.level.maze;
  if (shift.kind === 'open') {
    grid[shift.y][shift.x] = 0;
    run.shiftedOpen.add(key(shift.x, shift.y));
    run.shiftedGrown.delete(key(shift.x, shift.y));
    explore(run, shift.x, shift.y);
    say(run, 'The hedge parts — a new way blooms open!');
  } else {
    grid[shift.y][shift.x] = 1;
    run.shiftedGrown.add(key(shift.x, shift.y));
    run.shiftedOpen.delete(key(shift.x, shift.y));
    say(run, 'The hedge grows shut — the atlas redraws!');
  }
  run.shiftCount++;
  run.shiftFx = { x: shift.x, y: shift.y, kind: shift.kind, at: run.time };
  run.clickPath = [];
  if (run.king) { run.king.route = []; run.king.replanIn = 0; } // the King replans too
  // The keeper re-routes through the rewritten maze at once.
  if (run.rival && !run.rival.finished) {
    const from = [Math.round(run.rival.x), Math.round(run.rival.y)];
    const route = bfsPath(run.level.maze, from[0], from[1], run.level.exit.x, run.level.exit.y, null);
    if (route && route.length > 1) {
      run.rival.route = route;
      run.rival.t = Math.min(run.rival.t % 1, route.length - 1);
      run.rival.lastCell = 0;
    }
  }
  events.push('shift');
}

// Forecast countdown for the banner: seconds left, or null.
export function shiftCountdown(run) {
  if (!run.shift) return null;
  return Math.max(0, run.shift.executeAt - run.time);
}

export function explore(run, cx, cy) {
  // Autumn leaves fall wide: the chart fills from two cells further
  // off while the leaves are down.
  const reach = seasonOf(run).id === 'autumn' ? 6 : 4;
  const span = reach === 6 ? 4 : 3;
  for (let dy = -span; dy <= span; dy++)
    for (let dx = -span; dx <= span; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > reach) continue;
      const x = cx + dx, y = cy + dy;
      if (x >= 0 && y >= 0 && x < run.level.maze.w && y < run.level.maze.h)
        run.explored.add(key(x, y));
    }
}

export function mapPercent(run) {
  const total = run.level.maze.w * run.level.maze.h;
  return Math.min(100, Math.round((run.explored.size / total) * 100));
}

export function vineOpen(item, time) {
  if (item.cut) return true;
  const phase = ((time + (item.phase || 0)) % VINE_PERIOD) / VINE_PERIOD;
  return phase < 0.55;
}

function blockedCells(run) {
  const blocked = new Set();
  const frozen = seasonOf(run).id === 'winter'; // ponds freeze walkable
  for (const item of run.items.values()) {
    if (item.id === 'locked' && !item.open) blocked.add(key(item.x, item.y));
    if (item.id === 'pond' && !item.bridged && !frozen) blocked.add(key(item.x, item.y));
    if (item.id === 'vine' && !vineOpen(item, run.time)) blocked.add(key(item.x, item.y));
    if (item.id === 'fake' && !item.revealed) blocked.add(key(item.x, item.y));
  }
  return blocked;
}

export function passable(run, x, y) {
  const { maze } = run.level;
  if (x < 0 || y < 0 || x >= maze.w || y >= maze.h) return false;
  if (maze.grid[y][x] === 1) return false;
  return !blockedCells(run).has(key(x, y));
}

function say(run, text) { run.message = text; run.messageT = 2.6; }

// ---- Your Ghost ----------------------------------------------------------
// Every run is recorded cell by cell against the counted clock
// (time + penalties, the same number the finish card shows). The
// fastest finish on a maze is saved and attached to the next run
// as a ghost: a translucent Wren replaying that exact route at
// that exact pace, never waiting while you are stung or snared.
// The gap is counted honestly in BFS steps to the gate, and the
// finish verdict in seconds. Beating your ghost floors the finish
// at two stars — and re-records her faster.

function recordStep(run, x, y) {
  const t = Math.round((run.time + run.penalty) * 100) / 100;
  const last = run.record[run.record.length - 1];
  run.record.push([Math.max(t, last ? last[0] : 0), x, y]);
  if (run.record.length > 1200) run.record.splice(1, run.record.length - 1200);
}

// Build a ghost from a plain cell route run in `duration` seconds —
// the staging and self-test use it to field a best run honestly.
export function ghostFromRoute(route, duration) {
  const n = Math.max(1, route.length - 1);
  return {
    duration,
    route: route.map(([x, y], i) => [Math.round((duration * i / n) * 100) / 100, x, y]),
  };
}

export function attachGhost(run, data) {
  if (!data || !Array.isArray(data.route) || data.route.length < 2) return null;
  run.ghost = {
    def: GHOST,
    route: data.route,
    duration: data.duration || data.route[data.route.length - 1][0],
    x: data.route[0][1], y: data.route[0][2], dirX: 1, walkPhase: 0,
    idx: 0, finished: false,
  };
  updateGhost(run);
  return run.ghost;
}

export function updateGhost(run) {
  const ghost = run.ghost;
  if (!ghost) return;
  const now = run.time + run.penalty;
  const route = ghost.route;
  while (ghost.idx < route.length - 2 && route[ghost.idx + 1][0] <= now) ghost.idx++;
  const a = route[ghost.idx], b = route[Math.min(ghost.idx + 1, route.length - 1)];
  const span = Math.max(0.001, b[0] - a[0]);
  const f = Math.max(0, Math.min(1, (now - a[0]) / span));
  ghost.x = a[1] + (b[1] - a[1]) * f;
  ghost.y = a[2] + (b[2] - a[2]) * f;
  if (b[1] !== a[1]) ghost.dirX = Math.sign(b[1] - a[1]);
  ghost.walkPhase = now * 9;
  ghost.finished = now >= ghost.duration;
  if (ghost.finished) { ghost.x = route[route.length - 1][1]; ghost.y = route[route.length - 1][2]; }
}

// The live gap, counted in BFS steps to the gate: positive means
// your ghost is that many steps closer home than you are.
export function ghostReport(run) {
  if (!run.ghost) return null;
  const distToGate = (x, y) => {
    const route = bfsPath(run.level.maze, x, y, run.level.exit.x, run.level.exit.y, null);
    return route ? route.length - 1 : 0;
  };
  const ghostSteps = run.ghost.finished ? 0
    : distToGate(Math.round(run.ghost.x), Math.round(run.ghost.y));
  const wrenSteps = run.finished ? 0 : distToGate(run.cellX, run.cellY);
  return {
    gapSteps: wrenSteps - ghostSteps,
    ghostSteps, wrenSteps,
    ghostFinished: run.ghost.finished,
    duration: run.ghost.duration,
  };
}

// Entering a cell: pickups, traps, gates, the exit. Returns events for sound.
export function enterCell(run, x, y, events) {
  run.steps++;
  // A wrong turn: stepping into a dead end for the first time. The
  // atlas crosses it in red and the finish card counts it, so a
  // wandering route costs more than time.
  {
    const { grid, w, h } = run.level.maze;
    let open = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ax = x + dx, ay = y + dy;
      if (ax >= 0 && ay >= 0 && ax < w && ay < h && grid[ay][ax] === 0) open++;
    }
    const k = key(x, y);
    if (open === 1 && !run.deadSeen.has(k) &&
        !(x === run.level.start.x && y === run.level.start.y) &&
        !(x === run.level.exit.x && y === run.level.exit.y)) {
      run.deadSeen.add(k);
      run.wrongTurns++;
      run.popups.push({ x, y, text: '✕ WRONG TURN ' + run.wrongTurns, at: run.time });
    }
  }
  recordStep(run, x, y);
  bloomStep(run, x, y, events);
  explore(run, x, y);
  run.pathTrail.push([x, y]);
  if (run.pathTrail.length > 400) run.pathTrail.shift();
  const item = run.items.get(key(x, y));
  const { exit } = run.level;
  if (x === exit.x && y === exit.y) { finishRun(run); events.push('win'); return; }
  if (!item) return;
  switch (item.id) {
    case 'gem': {
      run.gems++; run.items.delete(key(x, y));
      // A sunshower pays double for treasure: the second helping is
      // banked in weatherPoints, counted on the finish card.
      if (weatherOf(run).id === 'sunshower') {
        run.weatherPoints += 250;
        run.popups.push({ x, y, text: '☀ SUNSHOWER ×2', at: run.time });
        say(run, 'Sun gem ' + run.gems + '/' + run.gemsTotal + ' — sunshower double!');
      } else say(run, 'Sun gem ' + run.gems + '/' + run.gemsTotal);
      events.push('gem'); break;
    }
    case 'seed': {
      run.seeds++; run.items.delete(key(x, y));
      if (weatherOf(run).id === 'sunshower') {
        run.weatherPoints += 750;
        run.popups.push({ x, y, text: '☀ SUNSHOWER ×2', at: run.time });
        say(run, 'Star seed in a sunshower — double points!');
      } else say(run, 'Star seed! Worth three gems.');
      events.push('seed'); break;
    }
    case 'clover': {
      run.clovers++; run.penalty = Math.max(-run.time, run.penalty - 5); run.items.delete(key(x, y));
      if (weatherOf(run).id === 'sunshower') run.weatherPoints += 150;
      say(run, 'Clover heart: −5s'); events.push('clover'); break;
    }
    case 'key': run.keys++; run.items.delete(key(x, y)); say(run, 'Brass key! Find the brass gate.'); events.push('key'); break;
    case 'cocoon': freeButterfly(run, x, y, events); break;
    case 'letter': {
      run.letterCarried = true; run.items.delete(key(x, y));
      run.popups.push({ x, y, text: '✉ LETTER FOUND!', at: run.time });
      say(run, run.letter.title + ' — carry it home to the golden gate!');
      events.push('letter'); break;
    }
    case 'shears': {
      const refill = TOOLS.find((tool) => tool.id === 'shears').refill;
      run.tools.shears += refill; run.items.delete(key(x, y));
      say(run, 'Hedge shears +' + refill + ' — press 1 facing a hedge to cut a shortcut!');
      events.push('tool'); break;
    }
    case 'lens': {
      const refill = TOOLS.find((tool) => tool.id === 'lens').refill;
      run.tools.lens += refill; run.items.delete(key(x, y));
      say(run, 'Map lens +' + refill + ' — press 2 to ping the atlas open!');
      events.push('tool'); break;
    }
    case 'boots': {
      const refill = TOOLS.find((tool) => tool.id === 'boots').refill;
      run.tools.boots += refill; run.bootsPace = true; run.items.delete(key(x, y));
      say(run, 'Swift boots +' + refill + ' dash, +40% pace — press 3 to dash!');
      events.push('tool'); break;
    }
    case 'switch': {
      for (const it of run.items.values()) if (it.id === 'pond') it.bridged = true;
      run.items.delete(key(x, y)); say(run, 'Bridge switch thrown — the pond is crossable!'); events.push('switch'); break;
    }
    case 'thorn': if (!item.sprung) { item.sprung = true; run.penalty += 3; run.hurts++; run.hurtFlash = 0.4; say(run, 'Thorns! +3s'); events.push('hurt'); } break;
    case 'snare': if (!item.sprung) { item.sprung = true; run.snare = 1.2; say(run, 'Root snare! Wiggle free…'); events.push('hurt'); } break;
    case 'spring': run.dash = 0.45; say(run, 'Boing!'); events.push('spring'); break;
    case 'gust': {
      const [gx, gy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][item.dir || 0];
      if (passable(run, x + gx, y + gy)) { run.clickPath = [[x + gx, y + gy]]; say(run, 'Gust! Shoved sideways.'); }
      events.push('gust'); break;
    }
    case 'portal': {
      if (run.portalCooldown <= 0) {
        const [tx, ty] = item.twin.split(',').map(Number);
        run.px = tx; run.py = ty; run.cellX = tx; run.cellY = ty;
        run.portalCooldown = 1.2; run.clickPath = [];
        recordStep(run, tx, ty); // the ghost blooms out of the ring too
        bloomStep(run, tx, ty, events);
        explore(run, tx, ty); say(run, 'Through the flower ring!'); events.push('portal');
      }
      break;
    }
    default: break;
  }
}

// Bumping a shut gate: keys, shears and painted exits resolve here.
export function bumpCell(run, x, y, events) {
  const item = run.items.get(key(x, y));
  if (!item) return;
  if (item.id === 'locked' && !item.open) {
    if (run.keys > 0) {
      run.keys--; item.open = true;
      say(run, 'The brass gate swings open!'); events.push('unlock');
    } else { say(run, 'Locked. A brass key is hidden in this garden.'); events.push('bonk'); }
  } else if (item.id === 'vine' && !vineOpen(item, run.time)) {
    if (run.tools.shears > 0) {
      run.tools.shears--; run.toolUses.shears++; item.cut = true;
      run.toolFx.push({ kind: 'shears', x, y, at: run.time });
      say(run, 'Snip! The vine gate is cut for good.'); events.push('snip');
    } else { say(run, 'The vines are shut — they breathe open soon.'); events.push('bonk'); }
  } else if (item.id === 'fake' && !item.revealed) {
    item.revealed = true; run.penalty += 2; run.hurts++; run.hurtFlash = 0.4;
    say(run, 'Painted on! +2s. The real gate glows gold.'); events.push('hurt');
  } else if (item.id === 'pond' && !item.bridged) {
    say(run, 'Too deep. Throw the bridge switch first.'); events.push('bonk');
  }
}

// ---- the active toolkit -------------------------------------------------
// Wren's pouch is a verb, not a trophy shelf: three charge-counted
// tools she fires herself, bound to keys 1/2/3 and clickable on the
// panel chips. Shears snip the hedge cell she faces into a flower
// arch — a shortcut the atlas redraws at once, the keeper and the
// King replanning through it like any shifted wall; opening a wall
// can never seal the garden, so no solver check is needed. The lens
// pings the atlas open in a wide ring and counts the new cells. The
// boots dash at double pace, bee-proof while the dash lasts. Every
// use is counted; a charge is only spent when the tool truly fires.

export function useTool(run, id, events) {
  if (!run || run.finished) return false;
  const def = TOOLS.find((tool) => tool.id === id);
  if (!def) return false;
  if (run.tools[id] <= 0) {
    say(run, def.name + ' spent — find more in the garden!');
    if (events) events.push('bonk');
    return false;
  }
  if (id === 'shears') {
    const { grid, w, h } = run.level.maze;
    const tx = run.cellX + (run.dirX || 0), ty = run.cellY + (run.dirY || 0);
    if (tx < 1 || ty < 1 || tx >= w - 1 || ty >= h - 1 || grid[ty][tx] !== 1) {
      say(run, 'Face a hedge, then press 1 to cut it!');
      if (events) events.push('bonk');
      return false;
    }
    grid[ty][tx] = 0;
    run.shiftedOpen.add(key(tx, ty));
    run.shiftedGrown.delete(key(tx, ty));
    run.cutCells.add(key(tx, ty));
    explore(run, tx, ty);
    run.clickPath = [];
    if (run.king) { run.king.route = []; run.king.replanIn = 0; }
    if (run.rival && !run.rival.finished) {
      const from = [Math.round(run.rival.x), Math.round(run.rival.y)];
      const route = bfsPath(run.level.maze, from[0], from[1], run.level.exit.x, run.level.exit.y, null);
      if (route && route.length > 1) {
        run.rival.route = route;
        run.rival.t = Math.min(run.rival.t % 1, route.length - 1);
        run.rival.lastCell = 0;
      }
    }
    run.popups.push({ x: tx, y: ty, text: '✂ SNIP! SHORTCUT', at: run.time });
    say(run, 'Snip! A shortcut blooms through the hedge.');
    run.toolFx.push({ kind: 'shears', x: tx, y: ty, at: run.time });
    if (events) events.push('snip');
  } else if (id === 'lens') {
    let charted = 0;
    const { w, h } = run.level.maze;
    for (let dy = -TOOLKIT.pingRadius; dy <= TOOLKIT.pingRadius; dy++)
      for (let dx = -TOOLKIT.pingRadius; dx <= TOOLKIT.pingRadius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > TOOLKIT.pingRadius) continue;
        const x = run.cellX + dx, y = run.cellY + dy;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const k = key(x, y);
        if (!run.explored.has(k)) { run.explored.add(k); charted++; }
      }
    run.popups.push({ x: run.cellX, y: run.cellY, text: '◎ PING +' + charted + ' CELLS', at: run.time });
    say(run, 'Lens ping — ' + charted + ' new cells inked into the atlas!');
    run.toolFx.push({ kind: 'lens', x: run.cellX, y: run.cellY, at: run.time, charted });
    if (events) events.push('ping');
  } else if (id === 'boots') {
    if (run.dash > 0.25) return false; // already dashing: keep the charge
    run.dash = TOOLKIT.dashSeconds;
    run.popups.push({ x: run.cellX, y: run.cellY, text: '» DASH!', at: run.time });
    say(run, 'Dash! Double pace — the bees cannot touch you.');
    run.toolFx.push({ kind: 'boots', x: run.cellX, y: run.cellY, at: run.time });
    if (events) events.push('dash');
  }
  run.tools[id]--;
  run.toolUses[id]++;
  if (run.toolFx.length > 6) run.toolFx.splice(0, run.toolFx.length - 6);
  checkMedals(run, events); // firing the third tool earns the Toolsmith
  return true;
}

export function toolUseTotal(run) {
  return run.toolUses.shears + run.toolUses.lens + run.toolUses.boots;
}

export function finishRun(run) {
  run.finished = true;
  run.finishedWeather = weatherOf(run).id; // the sky she came home under
  run.shift = null; // the hedge settles once Wren is home
  const total = run.time + run.penalty;
  const parTime = run.level.par * 0.42;
  const gemRatio = run.gemsTotal ? (run.gems + run.seeds * 3) / (run.gemsTotal + 3) : 1;
  let stars = 1;
  if (total <= parTime * 1.6) stars++;
  if (total <= parTime * 1.15 && gemRatio >= 0.5) stars++;
  run.stars = stars;
  run.finalTime = total;
  if (run.rival) {
    run.raceWon = !run.rival.finished;
    run.raceGapSteps = rivalProgress(run).stepsLeft;
    if (run.raceWon && run.stars < 2) run.stars = 2; // beating the keeper home is worth a star
  }
  if (run.king) {
    run.kingEscaped = true;
    if (run.kingCatches === 0 && run.stars < 2) run.stars = 2; // never caught by the King
  }
  // The ghost verdict: seconds either way against your best run.
  // Beating yourself home floors the finish at two stars.
  if (run.ghost) {
    updateGhost(run);
    run.ghostDeltaSec = Math.round((run.ghost.duration - total) * 10) / 10;
    run.ghostBeaten = total < run.ghost.duration;
    if (run.ghostBeaten && run.stars < GHOST.starFloor) run.stars = GHOST.starFloor;
  }
  // Blooming most of the garden is its own achievement: a finish that
  // flowered 40% of the paths never drops below two stars.
  if (bloomPercent(run) >= BLOOM.starFloorPercent && run.stars < 2) run.stars = 2;
  // Pip meets Wren at the gate; a well-scouted run — four finds
  // banked on the way — never drops below two stars either.
  // Coming home under a rainbow is its own luck: never below 2 stars.
  if (run.finishedWeather === 'rainbow' && run.stars < 2) run.stars = 2;
  if (run.pip) {
    if (run.pip.finds >= PIP.starFloorFinds && run.stars < 2) run.stars = 2;
    run.pip.state = 'perch';
    run.pip.x = run.level.exit.x - 1.75;
    run.pip.y = run.level.exit.y - 1.95;
    run.pip.dirX = 1;
  }
  // The keeper's letter, carried home: delivered at the gate for
  // festival points and a two-star floor; a first delivery stamps
  // her atlas row gold beside the stars.
  if (run.letterCarried && !run.letterDelivered) {
    run.letterDelivered = true;
    run.letterCarried = false;
    run.letterNew = !(run.letterBank || []).includes(run.letter.id);
    run.letterPoints = LETTER_POINTS;
    if (run.stars < 2) run.stars = 2;
  }
  // The whole parade home: every cocoon freed floors the finish
  // at two stars, wings fluttering through the golden gate.
  if (run.cocoonsTotal > 0 && run.butterflies.length >= run.cocoonsTotal &&
      run.stars < 2) run.stars = 2;
  // Gate medals land with the finish verdicts above all counted.
  checkMedals(run, null);
}

// The keeper advances along the true route, opening whatever bars it:
// brass gates swing, ponds bridge, vines get snipped — for both of
// you, which makes falling behind its own kind of strategy.
function updateRival(run, dt, events) {
  const rival = run.rival;
  if (!rival || rival.finished) return;
  rival.t += rival.pace * dt;
  rival.walkPhase += dt * rival.pace * 2.2;
  const total = rival.route.length - 1;
  if (rival.t >= total) {
    rival.t = total;
    rival.finished = true;
    rival.finishedAt = run.time + run.penalty;
    say(run, rival.def.name + ' reached the golden gate first!');
    events.push('sting');
  }
  const i = Math.floor(rival.t), f = rival.t - i;
  const a = rival.route[i], b = rival.route[Math.min(i + 1, total)];
  rival.x = a[0] + (b[0] - a[0]) * f;
  rival.y = a[1] + (b[1] - a[1]) * f;
  if (b[0] !== a[0]) rival.dirX = Math.sign(b[0] - a[0]);
  if (i !== rival.lastCell) {
    rival.lastCell = i;
    const item = run.items.get(key(a[0], a[1]));
    if (item && item.id === 'locked' && !item.open) {
      item.open = true;
      say(run, rival.def.name + ' unlocked the brass gate!');
      events.push('unlock');
    } else if (item && item.id === 'pond' && !item.bridged) {
      item.bridged = true;
      say(run, rival.def.name + ' bridged the pond!');
      events.push('switch');
    } else if (item && item.id === 'vine' && !item.cut) {
      item.cut = true;
      say(run, rival.def.name + ' snipped the vine gate!');
      events.push('unlock');
    }
  }
}

// One simulation tick. input = {dx, dy} held direction (or null).
export function updateRun(run, dt, input, events) {
  if (run.finished) return;
  run.time += dt;
  // The year turns: announce each new season and its rule.
  const turns = Math.floor(run.time / SEASON_PERIOD);
  if (turns > run.seasonTurns) {
    run.seasonTurns = turns;
    const season = seasonOf(run);
    say(run, season.icon + ' ' + season.name + ' — ' + season.blurb);
    events.push('season');
  }
  // The weather rolls in: announce each front and its rule; a
  // rainbow inks the chart around the treasure it arcs to.
  const weatherTurns = Math.floor(run.time / WEATHER_PERIOD);
  if (weatherTurns > run.weatherTurns) {
    run.weatherTurns = weatherTurns;
    const weather = weatherOf(run);
    say(run, weather.icon + ' ' + weather.name + ' — ' + weather.blurb);
    if (weather.id === 'rainbow') { applyRainbow(run); events.push('rainbow'); }
    else events.push('weather');
  }
  const weatherId = weatherOf(run).id;
  const seasonId = seasonOf(run).id;
  // In winter the hedge sleeps: no new shift is forecast, the shift
  // clock simply waits for the thaw.
  if (seasonId === 'winter' && !run.shift) run.nextShiftAt += dt;
  // The living hedge: arm the amber forecast, then shift on the clock.
  if (!run.shift && seasonId !== 'winter' && run.time >= run.nextShiftAt - HEDGE_SHIFT.forecast) {
    if (!planShift(run, run.nextShiftAt)) run.nextShiftAt += HEDGE_SHIFT.period;
  }
  if (run.shift && run.time >= run.shift.executeAt) executeShift(run, events);
  else if (!run.shift && run.time >= run.nextShiftAt)
    run.nextShiftAt = run.time + HEDGE_SHIFT.period; // no safe cell: try again next cycle
  if (run.messageT > 0) run.messageT -= dt;
  if (run.popups.length) run.popups = run.popups.filter((p) => run.time - p.at < 1.6);
  if (run.hurtFlash > 0) run.hurtFlash -= dt;
  if (run.portalCooldown > 0) run.portalCooldown -= dt;
  if (run.dash > 0) run.dash -= dt;

  // Bees patrol their BFS routes; a sting taxes the clock. Summer
  // wakes them up (+30%), winter sends them half asleep (half pace),
  // and rain grounds them altogether — sheltering slow under the
  // leaves, they cannot sting while it pours.
  const raining = weatherId === 'rain';
  const beePace = (seasonId === 'summer' ? 1.3 : seasonId === 'winter' ? 0.5 : 1) *
    (raining ? 0.3 : 1);
  for (const bee of run.bees) {
    bee.t += bee.dir * bee.speed * beePace * dt;
    if (bee.t >= bee.route.length - 1) { bee.t = bee.route.length - 1; bee.dir = -1; }
    if (bee.t <= 0) { bee.t = 0; bee.dir = 1; }
    const i = Math.floor(bee.t), f = bee.t - i;
    const a = bee.route[i], b = bee.route[Math.min(i + 1, bee.route.length - 1)];
    bee.x = a[0] + (b[0] - a[0]) * f;
    bee.y = a[1] + (b[1] - a[1]) * f;
    // A boot dash is bee-proof: she blurs past the sting. So is rain.
    if (!raining && run.stun <= 0 && run.dash <= 0 && Math.hypot(bee.x - run.px, bee.y - run.py) < 0.55) {
      if (run.shield > 0) {
        // The market honey shield eats the sting whole: no
        // penalty, no hurt against the clean run, just honey.
        run.shield--; run.stun = 0.6;
        run.popups.push({ x: run.cellX, y: run.cellY, text: '⬡ SHIELD BLOCKED!', at: run.time });
        say(run, 'Honey shield blocked the sting!');
        events.push('shield');
      } else {
        run.penalty += 5; run.hurts++; run.stun = 1.4; run.hurtFlash = 0.5;
        say(run, 'Stung! +5s'); events.push('sting');
      }
    }
  }
  // The keeper — and the King — never wait while Wren is stunned.
  // Neither does Pip: he keeps scouting while she shakes off a sting.
  // And your ghost least of all: she is your best run, already home
  // in the time it took, replaying whether you move or not.
  updateRival(run, dt, events);
  updateKing(run, dt, events);
  updatePip(run, dt, events);
  updateButterflies(run, dt, events);
  updateGhost(run);
  checkMedals(run, events); // live medals land the moment they are earned
  if (run.stun > 0) { run.stun -= dt; return; }
  if (run.snare > 0) { run.snare -= dt; return; }

  // Desired direction: held keys win, else follow the click path.
  let dx = 0, dy = 0;
  if (input && (input.dx || input.dy)) { dx = input.dx; dy = input.dy; run.clickPath = []; }
  else if (run.slide) { dx = run.slide[0]; dy = run.slide[1]; }
  else if (run.clickPath.length) {
    const [tx, ty] = run.clickPath[0];
    if (Math.hypot(run.px - tx, run.py - ty) < 0.06) run.clickPath.shift();
    else if (Math.abs(tx - run.px) > 0.04) dx = Math.sign(tx - run.px);
    else dy = Math.sign(ty - run.py);
  }
  if (!dx && !dy) { run.moving = false; run.slide = null; return; }
  run.dirX = dx; run.dirY = dy;

  const here = run.items.get(key(run.cellX, run.cellY));
  let speed = 4.6; // cells per second
  if (seasonId === 'summer') speed *= 1.15; // long light, quick boots
  if (weatherId === 'breeze') speed *= 1.1; // a tailwind down the paths
  if (run.bootsPace) speed *= 1.4; // the boots pickup's lasting pace
  if (run.dash > 0) speed *= TOOLKIT.dashPace; // boot dash / spring pad
  if (here && here.id === 'mud') speed *= 0.5;
  if (here && here.id === 'thorn') speed *= 0.7;

  // Move toward the next cell centre; slide along walls, never stick.
  const nx = run.cellX + dx, ny = run.cellY + dy;
  const atCentre = Math.abs(run.px - run.cellX) < 0.02 && Math.abs(run.py - run.cellY) < 0.02;
  if (atCentre && !passable(run, nx, ny)) {
    bumpCell(run, nx, ny, events);
    run.moving = false; run.slide = null; run.clickPath = [];
    return;
  }
  run.moving = true;
  run.walkPhase += dt * speed * 2.2;
  const step = speed * dt;
  // First align to the corridor centre line, then advance.
  if (dx !== 0) {
    run.py += Math.sign(run.cellY - run.py) * Math.min(step, Math.abs(run.cellY - run.py));
    run.px += dx * step;
  } else {
    run.px += Math.sign(run.cellX - run.px) * Math.min(step, Math.abs(run.cellX - run.px));
    run.py += dy * step;
  }
  const newCellX = Math.round(run.px), newCellY = Math.round(run.py);
  if (newCellX !== run.cellX || newCellY !== run.cellY) {
    if (!passable(run, newCellX, newCellY)) {
      run.px = run.cellX; run.py = run.cellY;
      bumpCell(run, newCellX, newCellY, events);
      run.slide = null; run.clickPath = [];
      return;
    }
    run.cellX = newCellX; run.cellY = newCellY;
    enterCell(run, newCellX, newCellY, events);
    const cell = run.items.get(key(newCellX, newCellY));
    run.slide = cell && cell.id === 'ice' ? [dx, dy] : null;
  }
}

export function formatTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return String(m).padStart(2, '0') + ':' + rest.toFixed(1).padStart(4, '0');
}

export function levelByNumber(n) {
  return buildLevel(LEVELS[Math.max(1, Math.min(LEVELS.length, n)) - 1]);
}
