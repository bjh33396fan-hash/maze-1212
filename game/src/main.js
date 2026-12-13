// ROLE: boot, screens and input — title, campaign of 48 levels across
// 6 gardens on the Grand Garden Atlas map (one winding path, finale
// nodes crowned, stars and locks from saved progress, a keeper
// guarding each garden), daily seed, endless time trial, rival race
// against the 6 garden keepers, the 6 keeper finales raced even in
// the campaign, the Hedge King hunting Wren through the last maze,
// the hedge shifting a wall every 16 seconds, the four seasons
// turning every 20 seconds over the run, the weather rolling over
// them every 18 — sunshower, rain, rainbow, breeze, each a rule —
// the bloom chain
// flowering every new path cell Wren steps on, Pip the robin scout
// flying errands over the hedges and charting the atlas from the
// air, Your Ghost — every finish recorded cell by cell, the best
// run on each maze saved beside the stars and replayed as a
// translucent cyan Wren racing her own route and pace on every
// replay, gap counted in steps, verdict in seconds — codex,
// keyboard (WASD/arrows plus 1/2/3 firing the active
// toolkit — shears cut a shortcut, lens pings the atlas, boots
// dash) + click-to-run mouse control (panel tool chips clickable
// too), saved stars, deterministic screenshot
// staging (which walks the bloom chain honestly, detours and all,
// and fires the toolkit for real in the staged frames) and
// the all-levels solver self-test (which also proves the shifts never
// seal the garden, the King can catch an idler and be outrun by a
// runner, the atlas holds all 48 nodes, the bloom chain grows on
// new ground and breaks on backtracking outside spring, and the
// four seasons all turn with their rules live, and Pip scouts,
// charts and banks finds on his own errands, and the toolkit cuts,
// pings and dashes on charges that only spend when they fire, the
// ghost of a recorded best run replays at its true pace and
// can be beaten home for the verdict, the garden festival's 12
// medals earn live and at the gate and bank beside the stars on
// the atlas (wrong turns into dead ends counted against the clean
// run), the festival market under the atlas — gems banked into a
// purse at the gate and spent on six wares (honey shield, tool
// packs, Pip's bell, chain ribbon) that ride into every run, and
// the 6 keeper letters — a sealed envelope hidden deep in every
// maze, fetched and carried home to the golden gate, stamped
// gold on her atlas row and banked beside the stars —
// the Maze Studio — paint your own 25x15 maze with 8 brushes,
// the BFS solver stamping it SOLVABLE with its par or SEALED
// after every stroke, and a playtest that runs the design
// under every campaign rule — the butterfly
// parade, 4 cocoons in every maze's dead ends freed into a
// fluttering conga behind Wren that pollinates the paths, 6
// kinds banked beside the stars —
// and the weather fronts all
// roll through with their rules live — sunshower doubling treasure
// points, rain grounding the bees stingless, a rainbow inking the
// chart around its treasure, a breeze carrying Pip quicker).

import { LEVELS, THEMES, COUNTS, RIVALS, HEDGE_SHIFT, TOOLS, BUTTERFLIES } from './data-world.js';
import { buildLevel, newRun, updateRun, updatePip, explore, finishRun, planShift, bloomStep, bloomPercent, seasonOf, weatherOf, applyRainbow, enterCell, passable, useTool, toolUseTotal, attachGhost, ghostFromRoute, ghostReport, updateGhost, attachMedals, checkMedals, medalCount, attachMarket, buyWare, wareOwned, attachLetters, letterCount, letterReport, newStudio, studioPaint, studioReport, buildStudioLevel, studioCode, studioFromCode, attachButterflies, freeButterfly, updateButterflies, butterflyKindCount } from './engine.js';
import { bfsPath, key } from './maze-gen.js';
import { drawGame, mazeGeometry, atlasNodePos, studioGeometry, W, H, PANEL, TOOL_CHIP } from './render.js';
import { playEvent, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);

function loadProgress() {
  try {
    const raw = localStorage.getItem('bloomward-progress');
    if (raw) {
      const prog = JSON.parse(raw);
      if (!prog.ghosts) prog.ghosts = {}; // best-run ghosts, by level
      if (!prog.medals) prog.medals = []; // festival medals banked
      if (prog.purse == null) prog.purse = 0; // banked sun gems
      if (!prog.wares) prog.wares = {}; // festival market wares owned
      if (!prog.letters) prog.letters = []; // keeper letters delivered
      if (!prog.butterflies) prog.butterflies = []; // butterfly kinds gathered
      return prog;
    }
  } catch (e) { /* fresh garden */ }
  return { unlocked: 1, stars: {}, best: {}, ghosts: {}, medals: [], purse: 0, wares: {}, letters: [], butterflies: [] };
}
function saveProgress() {
  try { localStorage.setItem('bloomward-progress', JSON.stringify(state.progress)); } catch (e) { /* private mode */ }
}

const state = {
  screen: 'title',
  run: null,
  demoRun: null,
  mode: 'campaign',
  modeLabel: 'Campaign',
  levelNum: 1,
  trialDepth: 0,
  trialClock: 0,
  paused: false,
  buttons: [],
  hoverId: null,
  progress: loadProgress(),
  studio: newStudio(),
  studioSeed: 121217,
  painting: false,
};
state.demoRun = stageRun(14, 0.55, 83.4);
state.run = state.demoRun;

function startLevel(num, mode) {
  state.mode = mode || 'campaign';
  state.levelNum = num;
  const def0 = LEVELS[Math.max(1, Math.min(LEVELS.length, num)) - 1];
  state.modeLabel = state.mode === 'daily' ? 'Daily Maze'
    : state.mode === 'trial' ? 'Time Trial ' + (state.trialDepth + 1)
    : def0.n === LEVELS.length && (state.mode === 'campaign' || state.mode === 'rival')
      ? 'Finale · Hedge King'
    : state.mode === 'rival' ? 'Rival Race vs ' + RIVALS[def0.theme].name
    : state.mode === 'campaign' && def0.n % 8 === 0
      ? 'Finale vs ' + RIVALS[def0.theme].name
    : 'Campaign';
  const def = LEVELS[Math.max(1, Math.min(LEVELS.length, num)) - 1];
  state.run = newRun(buildLevel(def), state.mode);
  // Your Ghost: if this maze has a saved best run, she races it.
  if (state.progress.ghosts && state.progress.ghosts[def.n])
    attachGhost(state.run, state.progress.ghosts[def.n]);
  // The festival medals already banked ride into every run, so
  // only honours still to win can be earned.
  attachMedals(state.run, state.progress.medals || []);
  // The festival market rides along: purse counted, wares armed.
  attachMarket(state.run, state.progress);
  // Letters already delivered ride along, so a first delivery of
  // this garden's letter stamps her atlas row gold.
  attachLetters(state.run, state.progress.letters || []);
  // Butterfly kinds already gathered ride along for the count.
  attachButterflies(state.run, state.progress.butterflies || []);
  if (state.mode === 'trial') {
    state.run.time = state.trialClock;
    state.run.nextShiftAt = state.run.time + HEDGE_SHIFT.period;
  }
  state.screen = 'play';
  state.paused = false;
}

function startDaily() {
  const today = new Date();
  const seedDay = today.getFullYear() * 372 + (today.getMonth() + 1) * 31 + today.getDate();
  const num = 1 + (seedDay % LEVELS.length);
  startLevel(num, 'daily');
}

function startTrial() {
  state.trialDepth = 0;
  state.trialClock = 0;
  startLevel(9, 'trial');
}

function startRival() {
  startLevel(Math.min(state.progress.unlocked, LEVELS.length), 'rival');
}

// The Maze Studio playtest: a solvable canvas runs as a true
// level under every campaign rule — bloom chain, seasons,
// weather, Pip, medals, market and the keeper's letter.
function startStudio() {
  if (!studioReport(state.studio).solvable) return false;
  state.mode = 'studio';
  state.modeLabel = 'Your Studio Maze';
  state.run = newRun(buildStudioLevel(state.studio), 'studio');
  attachMedals(state.run, state.progress.medals || []);
  attachMarket(state.run, state.progress);
  attachLetters(state.run, state.progress.letters || []);
  attachButterflies(state.run, state.progress.butterflies || []);
  state.screen = 'play';
  state.paused = false;
  return true;
}

// Deterministic staging for screenshots: walk Wren along the real
// solution, filling the map and pouch exactly as play would.
function stageRun(levelNum, fraction, time, mode, rivalFraction) {
  const level = buildLevel(LEVELS[levelNum - 1]);
  const run = newRun(level, mode || 'campaign');
  if (run.rival && rivalFraction != null) {
    // Stage the keeper honestly along her route: position and
    // any gates she has already opened follow from the same state
    // real play would have produced.
    run.rival.t = (level.solution.length - 1) * rivalFraction;
    const i = Math.floor(run.rival.t), f = run.rival.t - i;
    const a = level.solution[i], b = level.solution[Math.min(i + 1, level.solution.length - 1)];
    run.rival.x = a[0] + (b[0] - a[0]) * f;
    run.rival.y = a[1] + (b[1] - a[1]) * f;
    run.rival.dirX = Math.sign(b[0] - a[0]) || 1;
    run.rival.walkPhase = 2.6;
    run.rival.lastCell = i;
    for (let k = 0; k <= i; k++) {
      const item = run.items.get(key(level.solution[k][0], level.solution[k][1]));
      if (item && item.id === 'locked') item.open = true;
      if (item && item.id === 'pond') item.bridged = true;
      if (item && item.id === 'vine') item.cut = true;
    }
  }
  const upto = Math.floor(level.solution.length * fraction);
  const onSolution = new Set(level.solution.map(([x, y]) => key(x, y)));
  const { grid, w: mw, h: mh } = level.maze;
  let detours = 0;
  for (let i = 0; i <= upto; i++) {
    const [x, y] = level.solution[i];
    explore(run, x, y);
    bloomStep(run, x, y, null);
    run.pathTrail.push([x, y]);
    const item = run.items.get(key(x, y));
    if (item && item.id === 'gem') { run.gems++; run.items.delete(key(x, y)); }
    if (item && item.id === 'key') { run.keys++; run.items.delete(key(x, y)); }
    // Honest wandering: now and then Wren tries a dead-end branch off
    // the route and backs out, so the atlas crosses it in red exactly
    // as real play would.
    if (detours < 11 && i > 2 && i < upto - 1 && i % 2 === 1) {
      // Follow a side branch off the route to its dead end, then
      // back out the way she came.
      const seenBranch = new Set([key(x, y)]);
      const queue = [[x, y, []]];
      let branch = null;
      while (queue.length && !branch) {
        const [cx2, cy2, path] = queue.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx2 + dx, ny = cy2 + dy;
          if (nx < 0 || ny < 0 || nx >= mw || ny >= mh || grid[ny][nx] === 1) continue;
          if (onSolution.has(key(nx, ny)) || seenBranch.has(key(nx, ny))) continue;
          seenBranch.add(key(nx, ny));
          const nextPath = [...path, [nx, ny]];
          let open = 0;
          for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const ax = nx + ex, ay = ny + ey;
            if (ax >= 0 && ay >= 0 && ax < mw && ay < mh && grid[ay][ax] === 0) open++;
          }
          if (open === 1 && nextPath.length <= 10) { branch = nextPath; break; }
          if (nextPath.length < 10) queue.push([nx, ny, nextPath]);
        }
      }
      if (branch) {
        for (const [bx, by] of branch) { explore(run, bx, by); bloomStep(run, bx, by, null); run.pathTrail.push([bx, by]); }
        // The dead end at the branch's tip is a wrong turn, counted
        // exactly as enterCell counts it in real play.
        const [ex, ey] = branch[branch.length - 1];
        if (!run.deadSeen.has(ex + ',' + ey)) {
          run.deadSeen.add(ex + ',' + ey);
          run.wrongTurns++;
        }
        // Backing out of the dead end steps on bloomed ground, so the
        // chain breaks exactly as it would in real play.
        for (let k = branch.length - 2; k >= 0; k--) { bloomStep(run, branch[k][0], branch[k][1], null); run.pathTrail.push(branch[k]); }
        bloomStep(run, x, y, null);
        run.pathTrail.push([x, y]);
        detours += branch.length;
      }
    }
  }
  const [px, py] = level.solution[upto];
  const [nx, ny] = level.solution[Math.min(upto + 1, level.solution.length - 1)];
  run.px = px; run.py = py; run.cellX = px; run.cellY = py;
  run.dirX = Math.sign(nx - px) || 1; run.dirY = Math.sign(ny - py);
  run.moving = true;
  run.walkPhase = 2.2;
  run.time = time;
  run.steps = upto + detours * 2 + Math.floor(upto * 0.35);
  run.message = '';
  if (run.king) {
    // Stage the chase honestly: the King has stomped the true route
    // behind Wren and is seven steps back, awake
    // and hunting — exactly the state real play produces.
    const ki = Math.max(0, upto - 7);
    run.king.x = level.solution[ki][0];
    run.king.y = level.solution[ki][1];
    const [knx, kny] = level.solution[Math.min(ki + 1, level.solution.length - 1)];
    run.king.dirX = Math.sign(knx - run.king.x) || 1;
    run.king.walkPhase = 3.1;
    run.king.wakeAt = 0;
    run.king.trail = level.solution.slice(Math.max(0, ki - 26), ki + 1).map(([x, y]) => [x, y]);
  }
  // Pip has been scouting all run: simulate his errands honestly —
  // flight, charting, perches, finds — so his position, trail and
  // counts are the state real play would have produced by now.
  {
    const pipEvents = [];
    const pipSeconds = Math.min(time, 26);
    for (let i = 0; i < pipSeconds * 30; i++) updatePip(run, 1 / 30, pipEvents);
    // Keep erranding until he is clear of Wren's shoulder, so the
    // staged frame shows the scout at work, never covering her.
    let extra = 0;
    while ((Math.hypot(run.pip.x - run.px, run.pip.y - run.py) < 4.8 ||
        (run.king && Math.hypot(run.pip.x - run.king.x, run.pip.y - run.king.y) < 4.2)) &&
        extra < 12 * 30) {
      updatePip(run, 1 / 30, pipEvents);
      extra++;
    }
    run.popups = [];
  }
  // The hedge has been shifting all run; arm the next forecast a few
  // seconds out, exactly the state real play would be in at this time.
  run.shiftCount = Math.floor(time / HEDGE_SHIFT.period);
  run.nextShiftAt = time + 3.2;
  planShift(run, run.nextShiftAt);
  // Your Ghost has been racing all run too: her best finish on this
  // maze ran the true route ahead of where Wren stands now, so the
  // cyan gardener in her dashed ring and the gap objective are the
  // state a replay would honestly be in at this clock. A faster
  // best run is fielded until she stands clear of Wren and Pip, so
  // the staged frame never stacks the actors on one another.
  let ghostProgress = Math.min(0.97, fraction + 0.1);
  attachGhost(run, ghostFromRoute(level.solution, time / ghostProgress));
  while (ghostProgress < 0.95 &&
      (Math.hypot(run.ghost.x - run.px, run.ghost.y - run.py) < 5.6 ||
       Math.hypot(run.ghost.x - run.pip.x, run.ghost.y - run.pip.y) < 4.2)) {
    ghostProgress += 0.03;
    attachGhost(run, ghostFromRoute(level.solution, time / ghostProgress));
  }
  // The parade she has gathered on her detours: the three cocoons
  // nearest her walked ribbon hatched as she passed, and the
  // wings have been fluttering and pollinating behind her since —
  // simulated through the same update the live run calls.
  {
    const cocoons = [...run.items.values()].filter((it) => it.id === 'cocoon')
      .sort((a, b) => {
        const near = (c) => Math.min(...run.pathTrail.map(([x, y]) =>
          Math.abs(x - c.x) + Math.abs(y - c.y)));
        return near(a) - near(b);
      });
    for (const cocoon of cocoons.slice(0, 3))
      freeButterfly(run, cocoon.x, cocoon.y, null);
    run.popups = [];
    // Flutter them onto the ribbon and let a few pollination
    // beats land, exactly the state a real run would be in.
    for (let i = 0; i < 30 * 8; i++) updateButterflies(run, 1 / 30, null);
    run.popups = [];
    run.message = '';
  }
  return run;
}

function applyShot(n) {
  if (n === 1) {
    // The cover is the finale chase: maze 48, the Hedge King seven
    // steps behind Wren on the true route, hedge about to shift.
    state.run = stageRun(48, 0.6, 83.4, 'campaign');
    // A full pouch for the finale: starting charges plus the refills
    // the deep gardens dropped, all three chips lit on the panel.
    state.run.tools = { shears: 2, lens: 1, boots: 2 };
    state.run.bootsPace = true;
    // The festival market she has shopped at all campaign: a purse
    // of banked gems, honey shields against the bees, tool packs
    // fattening the pouch, Pip's bell and the chain ribbon armed.
    attachMarket(state.run, { purse: 23, wares: { 'honey-shield': 2,
      'shears-pack': 1, 'lens-pack': 1, 'boots-pack': 1,
      'pip-bell': 1, 'chain-ribbon': 1 } });
    // Gems gathered on her detours, removed from the maze as collected.
    for (const [k, item] of [...state.run.items]) {
      if (state.run.gems >= 11) break;
      if (item.id === 'gem') { state.run.gems++; state.run.items.delete(k); }
    }
    state.run.seeds = 1;
    // A rainbow has just landed over the finale: the front turned
    // at 72s, the arc marks the nearest unfound treasure and has
    // inked the chart around it, exactly as the turn does in play.
    state.run.weatherStartIdx = 2; // rainbow start + 4 turns = rainbow at 83s
    state.run.weatherTurns = 4;
    applyRainbow(state.run);
    state.run.popups = [];
    state.run.weatherPoints = 250; // a gem gathered in the last sunshower
    // Seven festival medals already banked, Chain Dancer among
    // them: gen 22 cleared the medal banner off the cover so the
    // chase itself is the one big moment — the banner still rises
    // live in play and the finish card still counts new medals.
    attachMedals(state.run, ['first-bloom', 'chain-dancer', 'atlas-hand',
      'gem-keeper', 'pip-friend', 'toolsmith', 'keeper-racer']);
    // Three keeper letters already delivered this campaign, and
    // Ember's sunset postcard is in Wren's pouch right now — fetched
    // from its dead end on her detours, carried home past the King.
    attachLetters(state.run, ['poppy-letter', 'bramble-letter', 'cider-letter']);
    for (const [k, item] of [...state.run.items])
      if (item.id === 'letter') state.run.items.delete(k);
    state.run.letterCarried = true;
    // Four butterfly kinds gathered across the campaign; three
    // wings of this maze's parade flutter behind her past the King.
    attachButterflies(state.run,
      ['rosewing', 'sunskipper', 'copperleaf', 'frostblue']);
    checkMedals(state.run, null);
    state.run.message = 'The Hedge King is right behind you — run!';
    state.run.messageT = 99;
    state.screen = 'play';
    state.modeLabel = 'Finale · Hedge King';
  } else if (n === 2) {
    // The Grand Garden Atlas mid-campaign: 30 mazes charted with the
    // stars real finishes would have banked, Wren standing on maze
    // 31 in the Winter Pine, the Glasshouse and Sunset Terrace still
    // locked wild beyond her. Same progress shape the save file
    // holds, rendered by the same atlas screen players click through.
    state.progress = { unlocked: 31, stars: {}, best: {}, ghosts: {},
      medals: ['first-bloom', 'chain-dancer', 'atlas-hand', 'pip-friend',
        'toolsmith', 'ghost-beater', 'keeper-racer'],
      // Mid-campaign at the festival market: gems banked from the
      // thirty charted mazes, four wares already hers, two to save for.
      purse: 17, wares: { 'honey-shield': 2, 'shears-pack': 1,
        'lens-pack': 1, 'pip-bell': 1 },
      // Three keeper letters delivered, three stamps still grey.
      letters: ['poppy-letter', 'bramble-letter', 'cider-letter'],
      // Three butterfly kinds gathered, three rows still grey-winged.
      butterflies: ['rosewing', 'sunskipper', 'copperleaf'] };
    for (let lvl = 1; lvl <= 30; lvl++) {
      state.progress.stars[lvl] = lvl % 5 === 0 ? 2 : lvl % 7 === 0 ? 1 : 3;
      state.progress.best[lvl] = 42 + lvl * 1.7;
    }
    state.screen = 'levels';
  } else if (n === 3) {
    // The Maze Studio mid-design: a real generated canvas, then
    // honest brush strokes through the same studioPaint the mouse
    // calls — a hedge grown here, gems and a second bee planted
    // there, every stroke kept only while the solver still stamps
    // the design SOLVABLE, exactly as a player's would be.
    state.studio = newStudio(121217);
    const studio = state.studio;
    const tryPaint = (brush, x, y) => {
      const before = JSON.stringify([studio.grid, [...studio.items],
        studio.start, studio.exit]);
      studio.brush = brush;
      if (!studioPaint(studio, x, y)) return;
      if (!studioReport(studio).solvable) {
        const [grid, items, start, exit] = JSON.parse(before);
        studio.grid = grid; studio.items = new Map(items);
        studio.start = start; studio.exit = exit;
      }
    };
    // Grow a hedge spur and plant treasure in the dead ends.
    for (const [x, y] of [[10, 7], [10, 8], [5, 11], [15, 3]])
      tryPaint('hedge', x, y);
    let planted = 0;
    for (let y = 1; y < studio.h - 1 && planted < 3; y++)
      for (let x = 1; x < studio.w - 1 && planted < 3; x++)
        if (studio.grid[y][x] === 0 && !studio.items.has(key(x, y)) &&
            (x * 7 + y * 13) % 17 === 0) { tryPaint('gem', x, y); planted++; }
    tryPaint('bee', 17, 11);
    tryPaint('thorn', 11, 7);
    studio.brush = 'gem';
    state.screen = 'studio';
  } else if (n === 4) {
    state.run = stageRun(30, 0.97, 96.5, 'rival', 0.87);
    const level = state.run.level;
    for (const [x, y] of level.solution) { explore(state.run, x, y); bloomStep(state.run, x, y, null); }
    // She spent the toolkit on the way home — a snipped shortcut, a
    // lens ping, a boot dash — fired through the same useTool the
    // keys call, so the finish card counts real uses.
    state.run.tools = { shears: 2, lens: 2, boots: 3 };
    state.run.bootsPace = true;
    // Seven festival medals banked on the way here; this finish —
    // ghost beaten, home under a rainbow — earns two more live at
    // the gate, and the card counts them.
    attachMedals(state.run, ['first-bloom', 'chain-dancer', 'atlas-hand',
      'pip-friend', 'toolsmith', 'keeper-racer', 'clean-run']);
    const toolEvents = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const tx = state.run.cellX + dx, ty = state.run.cellY + dy;
      if (tx > 0 && ty > 0 && tx < level.maze.w - 1 && ty < level.maze.h - 1 &&
          level.maze.grid[ty][tx] === 1) {
        state.run.dirX = dx; state.run.dirY = dy;
        if (useTool(state.run, 'shears', toolEvents)) break;
      }
    }
    useTool(state.run, 'lens', toolEvents);
    useTool(state.run, 'boots', toolEvents);
    state.run.popups = [];
    state.run.message = '';
    state.run.messageT = 0;
    state.run.px = level.exit.x; state.run.py = level.exit.y;
    state.run.cellX = level.exit.x; state.run.cellY = level.exit.y;
    state.run.gems = Math.max(0, state.run.gemsTotal - 1);
    state.run.seeds = 1;
    state.run.steps = level.par + 9;
    // She comes home under a rainbow: the front turned at 90s and
    // inked the chart around its treasure, and two gems on the way
    // were gathered in a sunshower for double points.
    state.run.weatherStartIdx = 1; // rain start + 5 turns = rainbow at 96s
    state.run.weatherTurns = 5;
    applyRainbow(state.run);
    state.run.popups = [];
    state.run.weatherPoints = 500;
    // Her best run on this maze took 108.0s; she has just beaten
    // her own ghost home by 11.5 seconds, and the card says so.
    attachGhost(state.run, ghostFromRoute(level.solution, 108.0));
    // Her purse before this maze's gems bank, and the wares she
    // has bought with the campaign's takings so far.
    state.progress.purse = 14;
    state.progress.wares = { 'honey-shield': 1, 'shears-pack': 1,
      'boots-pack': 1, 'pip-bell': 1 };
    attachMarket(state.run, state.progress);
    // Frost's winter invitation was fetched on the way home and is
    // delivered at this gate — a first delivery, stamped gold.
    attachLetters(state.run, ['poppy-letter', 'bramble-letter', 'cider-letter']);
    for (const [k, item] of [...state.run.items])
      if (item.id === 'letter') state.run.items.delete(k);
    state.run.letterCarried = true;
    // The whole parade comes home with her: the last cocoon on
    // her detours hatched too, four wings through the golden gate.
    attachButterflies(state.run,
      ['rosewing', 'sunskipper', 'copperleaf', 'frostblue']);
    for (const item of [...state.run.items.values()])
      if (item.id === 'cocoon') freeButterfly(state.run, item.x, item.y, null);
    for (let i = 0; i < 30 * 5; i++) updateButterflies(state.run, 1 / 30, null);
    state.run.popups = [];
    finishRun(state.run);
    // The gems she gathered bank into the purse at the gate.
    state.run.purseBanked = state.run.gems;
    state.progress.purse += state.run.gems;
    state.run.purse = state.progress.purse;
    state.run.stars = 3;
    // Loop closure staged honestly (gen 36): 29 mazes already
    // charted with the atlas formula's stars, this finish banks
    // its three and unlocks LV 31 — the saved strip counts it.
    for (let lvl = 1; lvl <= 29; lvl++)
      state.progress.stars[lvl] = lvl % 5 === 0 ? 2 : lvl % 7 === 0 ? 1 : 3;
    state.progress.stars[30] = 3;
    state.progress.unlocked = 31;
    state.run.justUnlocked = 31;
    state.screen = 'win';
    state.modeLabel = 'Rival Race vs Frost';
  }
  if (n === 2 || n === 3) state.modeLabel = 'Campaign';
  draw(performance.now() / 1000);
  document.title = 'shot ready';
}

// Solver self-test: every level proven solvable, gates unbypassable,
// and a click-path walk through level 1 reaches the golden gate.
function selfTest() {
  const failures = [];
  let pars = [];
  for (const def of LEVELS) {
    const level = buildLevel(def);
    pars.push(level.par);
    if (!level.verified.ok) failures.push('level ' + def.n + ': ' + level.verified.problems.join(', '));
    if (level.par < 12) failures.push('level ' + def.n + ': par too short ' + level.par);
  }
  const run = newRun(buildLevel(LEVELS[0]), 'campaign');
  run.clickPath = run.level.solution.slice(1);
  const events = [];
  let ticks = 0;
  while (!run.finished && ticks < 30000) {
    updateRun(run, 1 / 60, null, events);
    ticks++;
  }
  if (!run.finished) failures.push('level 1 click-walk never finished');
  // Bloom-chain proof: the click-walk flowers the route it ran (bloom
  // percent counted, a real chain built, points banked), and stepping
  // back onto bloomed ground breaks a fresh chain to zero.
  if (run.bloomed.size < run.level.par * 0.8)
    failures.push('bloom carpet only ' + run.bloomed.size + ' cells on level 1 walk');
  if (run.bestChain < 8) failures.push('best bloom chain only ' + run.bestChain);
  if (!run.bloomPoints) failures.push('bloom chain banked no points');
  {
    // Level 1 starts in spring: the chain grows, pays double, and
    // holds through a backtrack; once summer turns, backtracking
    // breaks it as always.
    const fresh = newRun(buildLevel(LEVELS[0]), 'campaign');
    if (seasonOf(fresh).id !== 'spring') failures.push('level 1 does not start in spring');
    const [ax, ay] = fresh.level.solution[1];
    bloomStep(fresh, ax, ay, null);
    if (fresh.bloomChain !== 2) failures.push('bloom chain did not grow on new ground');
    if (fresh.bloomPoints !== 30) failures.push('spring bloom did not pay double: ' + fresh.bloomPoints);
    bloomStep(fresh, fresh.level.start.x, fresh.level.start.y, null);
    if (fresh.bloomChain !== 2) failures.push('spring did not hold the bloom chain');
    fresh.time = 25; // summer
    bloomStep(fresh, fresh.level.start.x, fresh.level.start.y, null);
    if (fresh.bloomChain !== 0) failures.push('backtracking did not break the bloom chain');
  }
  // Rival race proof, both directions: Wren click-running the true
  // route beats Poppy home on level 5, and Fern alone — no player
  // input at all — unlocks, bridges and snips her way home on the
  // gated Glasshouse level 38, so the keeper can never soft-lock.
  if (COUNTS.rivals !== 6 || COUNTS.modes !== 4) failures.push('counts rivals/modes wrong');
  if (COUNTS.finales !== 6 || COUNTS.kings !== 1) failures.push('counts finales/kings wrong');
  if (COUNTS.seasons !== 4) failures.push('counts seasons wrong');
  if (COUNTS.scouts !== 1) failures.push('counts scouts wrong');
  if (COUNTS.ghosts !== 1) failures.push('counts ghosts wrong');
  if (COUNTS.weathers !== 4) failures.push('counts weathers wrong');
  if (COUNTS.medals !== 12) failures.push('counts medals wrong');
  // Finale proof: every garden's eighth maze races its keeper even
  // in the campaign, ordinary mazes do not, and maze 48 is the
  // King's chase instead of a race.
  if (!newRun(buildLevel(LEVELS[7]), 'campaign').rival)
    failures.push('campaign finale level 8 has no keeper race');
  if (newRun(buildLevel(LEVELS[6]), 'campaign').rival)
    failures.push('ordinary campaign level 7 unexpectedly races');
  const kingRun = newRun(buildLevel(LEVELS[47]), 'campaign');
  if (!kingRun.king || kingRun.rival) failures.push('level 48 is not the King chase');
  // King proof, both directions: an idler mid-route is caught (the
  // +10s lands and the King returns to his throne stunned), and a
  // runner on the true route outruns him home uncaught.
  let kingCatchTicks = 0;
  {
    const idle = newRun(buildLevel(LEVELS[47]), 'campaign');
    const mid = idle.level.solution[Math.floor(idle.level.solution.length * 0.4)];
    idle.px = mid[0]; idle.py = mid[1]; idle.cellX = mid[0]; idle.cellY = mid[1];
    while (!idle.kingCatches && kingCatchTicks < 60 * 60) {
      updateRun(idle, 1 / 60, null, events);
      kingCatchTicks++;
    }
    if (!idle.kingCatches) failures.push('King never caught an idler on level 48');
    if (idle.penalty < 10) failures.push('King catch did not cost 10s');
    if (idle.king.x !== idle.level.start.x || idle.king.stun <= 0)
      failures.push('King did not return to his throne stunned');
  }
  let kingEscapeTicks = 0;
  {
    const runner = newRun(buildLevel(LEVELS[47]), 'campaign');
    for (const it of runner.items.values()) {
      if (it.id === 'locked') it.open = true;
      if (it.id === 'pond') it.bridged = true;
      if (it.id === 'vine') it.cut = true;
    }
    runner.clickPath = runner.level.solution.slice(1);
    while (!runner.finished && kingEscapeTicks < 30000) {
      updateRun(runner, 1 / 60, null, events);
      kingEscapeTicks++;
    }
    if (!runner.finished) failures.push('runner never escaped the King on level 48');
    if (runner.kingCatches) failures.push('King caught a clean runner ' + runner.kingCatches + 'x');
    if (!runner.kingEscaped) failures.push('kingEscaped not recorded');
  }
  const race = newRun(buildLevel(LEVELS[4]), 'rival');
  race.clickPath = race.level.solution.slice(1);
  let raceTicks = 0;
  while (!race.finished && raceTicks < 30000) {
    updateRun(race, 1 / 60, null, events);
    raceTicks++;
  }
  if (!race.finished || race.raceWon !== true)
    failures.push('rival race level 5 not won by click-walk');
  const keeper = newRun(buildLevel(LEVELS[37]), 'rival');
  let keeperTicks = 0;
  while (!keeper.rival.finished && keeperTicks < 60 * 180) {
    updateRun(keeper, 1 / 60, null, events);
    keeperTicks++;
  }
  const gatesLeft = [...keeper.items.values()]
    .filter((it) => (it.id === 'locked' && !it.open) || (it.id === 'pond' && !it.bridged)).length;
  if (!keeper.rival.finished) failures.push('keeper never reached the gate on level 38');
  if (gatesLeft) failures.push('keeper left ' + gatesLeft + ' gates shut on her route');
  // Hedge-shift proof: idle on level 5 through two shift cycles — the
  // amber forecast must arm ahead of each shift, one wall must open
  // and one path grow shut, and afterwards the gate and every item
  // must still be reachable and click-walkable to the finish.
  const shifty = newRun(buildLevel(LEVELS[4]), 'campaign');
  let forecastSeen = 0;
  for (let i = 0; i < 60 * 40; i++) {
    updateRun(shifty, 1 / 60, null, events);
    if (shifty.shift) forecastSeen++;
  }
  if (!forecastSeen) failures.push('hedge shift forecast never armed');
  if (shifty.shiftCount < 2) failures.push('only ' + shifty.shiftCount + ' hedge shifts in 40s');
  if (!shifty.shiftedOpen.size || !shifty.shiftedGrown.size)
    failures.push('hedge did not both open and grow');
  const afterShift = bfsPath(shifty.level.maze, shifty.cellX, shifty.cellY,
    shifty.level.exit.x, shifty.level.exit.y, null);
  if (!afterShift) failures.push('exit sealed after hedge shifts');
  if (afterShift) {
    shifty.clickPath = afterShift.slice(1);
    let shiftWalkTicks = 0;
    while (!shifty.finished && shiftWalkTicks < 30000) {
      updateRun(shifty, 1 / 60, null, events);
      shiftWalkTicks++;
      // The hedge keeps shifting under the walk; a player reclicks,
      // so the proof replans from wherever Wren stands.
      if (shiftWalkTicks % 600 === 0) {
        const replan = bfsPath(shifty.level.maze, shifty.cellX, shifty.cellY,
          shifty.level.exit.x, shifty.level.exit.y, null);
        if (replan) shifty.clickPath = replan.slice(1);
      }
    }
    if (!shifty.finished) failures.push('post-shift click-walk never finished');
  }
  // Season proof: idle through a full year on level 5 — all four
  // seasons must turn over the run; autumn must chart wider than
  // spring; winter must freeze the Glasshouse pond walkable while
  // the hedge sleeps through its shift clock.
  let seasonTurns = 0;
  {
    const year = newRun(buildLevel(LEVELS[4]), 'campaign');
    const seenSeasons = new Set([seasonOf(year).id]);
    for (let i = 0; i < 60 * 85; i++) {
      updateRun(year, 1 / 60, null, events);
      seenSeasons.add(seasonOf(year).id);
    }
    seasonTurns = year.seasonTurns;
    if (seenSeasons.size !== 4) failures.push('only ' + seenSeasons.size + ' seasons turned in 85s');
    if (seasonTurns < 4) failures.push('season turned only ' + seasonTurns + 'x in 85s');
    const chart = newRun(buildLevel(LEVELS[4]), 'campaign');
    chart.explored.clear(); chart.time = 5; // spring (summer garden + 0 turns is summer; force below)
    chart.seasonStartIdx = 0; chart.time = 5;
    explore(chart, 8, 6);
    const springChart = chart.explored.size;
    chart.explored.clear(); chart.time = 45; // autumn
    explore(chart, 8, 6);
    if (chart.explored.size <= springChart)
      failures.push('autumn did not chart wider: ' + chart.explored.size + ' vs ' + springChart);
    // Whichever Glasshouse maze planted a pond this geometry.
    let pondRun = null, pond = null;
    for (let n = 33; n <= 40 && !pond; n++) {
      pondRun = newRun(buildLevel(LEVELS[n - 1]), 'campaign');
      pond = [...pondRun.items.values()].find((it) => it.id === 'pond');
    }
    if (!pond) failures.push('no Glasshouse pond to freeze');
    else {
      pondRun.time = 5; // spring in the Glasshouse
      if (passable(pondRun, pond.x, pond.y)) failures.push('pond passable before winter');
      pondRun.time = 65; // winter
      if (seasonOf(pondRun).id !== 'winter') failures.push('level 39 at 65s is not winter');
      if (!passable(pondRun, pond.x, pond.y)) failures.push('winter pond not frozen walkable');
      pondRun.nextShiftAt = pondRun.time + 1;
      for (let i = 0; i < 60 * 3; i++) updateRun(pondRun, 1 / 60, null, events);
      if (pondRun.shift) failures.push('hedge forecast a shift in winter');
    }
  }
  // Pip proof: an idler's robin still works — 30 seconds on level 5
  // with no player input, Pip must bank real finds, chart atlas
  // cells from the air and score his find points.
  let pipFinds = 0, pipCharted = 0;
  {
    const scout = newRun(buildLevel(LEVELS[4]), 'campaign');
    const exploredBefore = scout.explored.size;
    for (let i = 0; i < 60 * 30; i++) updateRun(scout, 1 / 60, null, events);
    pipFinds = scout.pip.finds;
    pipCharted = scout.pip.charted;
    if (pipFinds < 2) failures.push('Pip banked only ' + pipFinds + ' finds in 30s idle');
    if (pipCharted < 40) failures.push('Pip charted only ' + pipCharted + ' cells in 30s idle');
    if (scout.explored.size <= exploredBefore) failures.push('atlas did not fill from Pip scouting');
    if (scout.pip.points !== pipFinds * 25) failures.push('Pip find points wrong: ' + scout.pip.points);
  }
  // Toolkit proof: charges carried from maze 1, each tool fires for
  // real and only spends on success — shears snip an interior hedge
  // into a shortcut the solver still walks home through, the lens
  // ping inks new atlas cells, the boot dash runs bee-proof, and a
  // spent tool refuses without going negative.
  let toolUses = 0;
  {
    if (COUNTS.tools !== 3) failures.push('counts tools wrong');
    const kit = newRun(buildLevel(LEVELS[4]), 'campaign');
    for (const tool of TOOLS)
      if (kit.tools[tool.id] !== tool.start)
        failures.push('toolkit start charges wrong for ' + tool.id);
    // Stand on a route cell with an interior hedge beside it and cut.
    let cut = false;
    for (const [cx, cy] of kit.level.solution) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const tx = cx + dx, ty = cy + dy;
        if (tx > 0 && ty > 0 && tx < kit.level.maze.w - 1 && ty < kit.level.maze.h - 1 &&
            kit.level.maze.grid[ty][tx] === 1) {
          kit.px = cx; kit.py = cy; kit.cellX = cx; kit.cellY = cy;
          kit.dirX = dx; kit.dirY = dy;
          cut = useTool(kit, 'shears', events);
          if (cut && kit.level.maze.grid[ty][tx] !== 0)
            failures.push('shears did not open the hedge cell');
          break;
        }
      }
      if (cut) break;
    }
    if (!cut) failures.push('shears never cut a hedge on level 5');
    if (kit.tools.shears !== 0 || kit.toolUses.shears !== 1)
      failures.push('shears charge/use counting wrong');
    if (useTool(kit, 'shears', events) || kit.tools.shears !== 0)
      failures.push('spent shears fired again or went negative');
    if (!bfsPath(kit.level.maze, kit.cellX, kit.cellY, kit.level.exit.x, kit.level.exit.y, null))
      failures.push('exit unreachable after shears cut');
    const exploredBeforePing = kit.explored.size;
    if (!useTool(kit, 'lens', events)) failures.push('lens ping refused with a charge');
    if (kit.explored.size <= exploredBeforePing)
      failures.push('lens ping inked no new atlas cells');
    if (!useTool(kit, 'boots', events) || kit.dash <= 0)
      failures.push('boot dash did not start');
    // Bee-proof: a bee sitting on Wren mid-dash cannot sting her.
    const penaltyBefore = kit.penalty;
    kit.bees = [{ route: [[kit.cellX, kit.cellY], [kit.cellX, kit.cellY]],
      t: 0, dir: 1, speed: 0, x: kit.px, y: kit.py }];
    updateRun(kit, 1 / 60, null, events);
    if (kit.penalty !== penaltyBefore) failures.push('bee stung Wren mid-dash');
    toolUses = toolUseTotal(kit);
    if (toolUses !== 3) failures.push('toolkit uses counted ' + toolUses + ', want 3');
  }
  // Ghost proof: the level-1 click-walk was recorded cell by cell;
  // replaying that record as a ghost at half pace, an idler watches
  // her advance and lead on the gap count, and a runner on the true
  // route beats her home for the verdict — while a ghost recorded
  // twice as fast beats the same runner. The opponent is yourself,
  // at exactly the pace you set.
  let ghostGap = 0, ghostDelta = 0;
  {
    if (run.record.length < run.level.par)
      failures.push('run recorded only ' + run.record.length + ' cells');
    const recorded = { duration: run.finalTime, route: run.record };
    const slowGhost = {
      duration: recorded.duration * 2,
      route: recorded.route.map(([t, x, y]) => [t * 2, x, y]),
    };
    const idle = newRun(buildLevel(LEVELS[0]), 'campaign');
    attachGhost(idle, slowGhost);
    for (let i = 0; i < 60 * 6; i++) updateRun(idle, 1 / 60, null, events);
    const rep = ghostReport(idle);
    ghostGap = rep ? rep.gapSteps : 0;
    if (!idle.ghost || idle.ghost.idx < 3)
      failures.push('ghost did not advance while Wren idled');
    if (!rep || rep.gapSteps <= 0)
      failures.push('ghost gap did not show her leading: ' + (rep && rep.gapSteps));
    const chaser = newRun(buildLevel(LEVELS[0]), 'campaign');
    attachGhost(chaser, slowGhost);
    chaser.clickPath = chaser.level.solution.slice(1);
    let ghostTicks = 0;
    while (!chaser.finished && ghostTicks < 30000) {
      updateRun(chaser, 1 / 60, null, events);
      ghostTicks++;
    }
    ghostDelta = chaser.ghostDeltaSec;
    if (!chaser.finished || chaser.ghostBeaten !== true || ghostDelta <= 0)
      failures.push('runner did not beat the slow ghost: ' + ghostDelta);
    const fastGhost = {
      duration: recorded.duration / 2,
      route: recorded.route.map(([t, x, y]) => [t / 2, x, y]),
    };
    const beaten = newRun(buildLevel(LEVELS[0]), 'campaign');
    attachGhost(beaten, fastGhost);
    beaten.clickPath = beaten.level.solution.slice(1);
    let beatenTicks = 0;
    while (!beaten.finished && beatenTicks < 30000) {
      updateRun(beaten, 1 / 60, null, events);
      beatenTicks++;
    }
    if (!beaten.finished || beaten.ghostBeaten !== false || beaten.ghostDeltaSec >= 0)
      failures.push('fast ghost did not beat the runner: ' + beaten.ghostDeltaSec);
    if (!beaten.ghost.finished) failures.push('fast ghost not home at the finish');
  }
  // Weather proof: all four fronts roll over an idling run in 75s
  // and the rainbow inks the chart on its turn; a sunshower pays
  // double for a gem; rain grounds a bee sitting on Wren stingless;
  // a breeze carries Pip half again as far; and a slow finish
  // under a rainbow still floors at two stars.
  let weatherTurnsProof = 0, rainbowChartedProof = 0, weatherPointsProof = 0;
  {
    const sky = newRun(buildLevel(LEVELS[0]), 'campaign');
    const seenWeather = new Set([weatherOf(sky).id]);
    const skyEvents = [];
    for (let i = 0; i < 75 * 30; i++) {
      updateRun(sky, 1 / 30, null, skyEvents);
      seenWeather.add(weatherOf(sky).id);
    }
    weatherTurnsProof = sky.weatherTurns;
    if (seenWeather.size !== 4) failures.push('only ' + seenWeather.size + ' weathers rolled in 75s');
    if (weatherTurnsProof < 4) failures.push('weather turned only ' + weatherTurnsProof + 'x in 75s');
    // On a fresh chart the rainbow's foot is blank paper: it inks.
    const arc = newRun(buildLevel(LEVELS[4]), 'campaign');
    rainbowChartedProof = applyRainbow(arc);
    if (rainbowChartedProof <= 0 || arc.rainbowCharted !== rainbowChartedProof)
      failures.push('rainbow inked no chart cells');
    const shower = newRun(buildLevel(LEVELS[0]), 'campaign');
    if (weatherOf(shower).id !== 'sunshower') failures.push('level 1 does not open in a sunshower');
    const gem = [...shower.items.values()].find((item) => item.id === 'gem');
    if (gem) enterCell(shower, gem.x, gem.y, []);
    weatherPointsProof = shower.weatherPoints;
    if (weatherPointsProof !== 250) failures.push('sunshower gem paid ' + weatherPointsProof + ', not double');
    const wet = newRun(buildLevel(LEVELS[29]), 'campaign');
    wet.weatherStartIdx = 1; // rain from the first second
    if (weatherOf(wet).id !== 'rain') failures.push('staged rain is not rain');
    if (wet.bees.length) {
      wet.bees[0].x = wet.px; wet.bees[0].y = wet.py;
      const before = wet.penalty;
      for (let i = 0; i < 30; i++) updateRun(wet, 1 / 30, null, []);
      if (wet.penalty !== before) failures.push('grounded bee stung in the rain');
    } else failures.push('level 30 has no bee for the rain proof');
    const pipDist = (startIdx) => {
      const r = newRun(buildLevel(LEVELS[0]), 'campaign');
      r.weatherStartIdx = startIdx;
      r.pip.x = r.level.start.x; r.pip.y = r.level.start.y;
      r.pip.state = 'scout';
      r.pip.target = { x: r.level.exit.x, y: r.level.exit.y, id: 'exit', label: 'GOLDEN GATE' };
      const x0 = r.pip.x, y0 = r.pip.y;
      for (let i = 0; i < 30; i++) updatePip(r, 1 / 30, []);
      return Math.hypot(r.pip.x - x0, r.pip.y - y0);
    };
    const calmDist = pipDist(0), breezeDist = pipDist(3);
    if (!(breezeDist > calmDist * 1.3))
      failures.push('breeze did not carry Pip quicker: ' + breezeDist + ' vs ' + calmDist);
    const slow = newRun(buildLevel(LEVELS[0]), 'campaign');
    slow.time = 1000; slow.penalty = 500;
    slow.weatherStartIdx = 3; // breeze start + 55 turns = rainbow at 1000s
    if (weatherOf(slow).id !== 'rainbow') failures.push('staged rainbow finish is not rainbow');
    finishRun(slow);
    if (slow.finishedWeather !== 'rainbow' || slow.stars < 2)
      failures.push('rainbow finish did not floor at 2 stars: ' + slow.stars);
  }
  // Festival medal proof: a chain grown to ×15 earns Chain Dancer
  // live with points and banner, banked medals never re-earn, a
  // dead end counts one wrong turn however often it is re-entered,
  // and a hurt-free finish earns Clean Run at the gate while a
  // hurt one does not.
  let medalProof = 0, wrongProof = 0, cleanProof = 0;
  {
    const fest = newRun(buildLevel(LEVELS[4]), 'campaign');
    attachMedals(fest, []);
    fest.bestChain = 15;
    const fresh = checkMedals(fest, []);
    if (!fest.medalsEarned.includes('chain-dancer') || fresh.length !== 1)
      failures.push('chain x15 earned no Chain Dancer: ' + fest.medalsEarned.join(','));
    if (fest.medalPoints !== 500 || !fest.medalToast || fest.medalToast.id !== 'chain-dancer')
      failures.push('medal points/banner wrong: ' + fest.medalPoints);
    checkMedals(fest, []);
    if (fest.medalsEarned.length !== 1 || medalCount(fest) !== 1)
      failures.push('medal re-earned on a second check');
    const banked = newRun(buildLevel(LEVELS[4]), 'campaign');
    attachMedals(banked, ['chain-dancer']);
    banked.bestChain = 20;
    checkMedals(banked, []);
    if (banked.medalsEarned.includes('chain-dancer'))
      failures.push('banked medal re-earned');
    medalProof = fest.medalsEarned.length + medalCount(banked);
    // One dead end, entered twice, is one wrong turn.
    const wander = newRun(buildLevel(LEVELS[0]), 'campaign');
    const { grid, w, h } = wander.level.maze;
    let dead = null;
    for (let y = 1; y < h - 1 && !dead; y++) for (let x = 1; x < w - 1; x++) {
      if (grid[y][x] !== 0) continue;
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (grid[y + dy][x + dx] === 0) open++;
      if (open === 1 && !(x === wander.level.start.x && y === wander.level.start.y) &&
          !(x === wander.level.exit.x && y === wander.level.exit.y)) { dead = [x, y]; break; }
    }
    if (!dead) failures.push('level 1 has no dead end for the wrong-turn proof');
    else {
      enterCell(wander, dead[0], dead[1], []);
      enterCell(wander, dead[0], dead[1], []);
      wrongProof = wander.wrongTurns;
      if (wrongProof !== 1) failures.push('dead end counted ' + wrongProof + ' wrong turns, not 1');
    }
    const clean = newRun(buildLevel(LEVELS[0]), 'campaign');
    attachMedals(clean, ['first-bloom', 'chain-dancer', 'bloom-master', 'atlas-hand',
      'gem-keeper', 'pip-friend', 'toolsmith', 'ghost-beater', 'keeper-racer',
      'king-outrunner', 'rainbow-home']);
    finishRun(clean);
    if (!clean.medalsEarned.includes('clean-run'))
      failures.push('hurt-free finish earned no Clean Run');
    const hurt = newRun(buildLevel(LEVELS[0]), 'campaign');
    attachMedals(hurt, clean.medalBank);
    hurt.hurts = 1;
    finishRun(hurt);
    if (hurt.medalsEarned.includes('clean-run'))
      failures.push('hurt finish earned Clean Run');
    cleanProof = clean.medalsEarned.length;
  }
  // Festival market proof: buying deducts the purse and caps,
  // a short purse is refused untouched, packs fatten the pouch,
  // the honey shield eats a sting with no penalty or hurt, and
  // the chain ribbon holds the chain through one backtrack only.
  let marketProof = 0, shieldProof = 0, ribbonProof = 0;
  {
    const prog = { purse: 20, wares: {} };
    if (!buyWare(prog, 'honey-shield') || prog.purse !== 14)
      failures.push('buying a honey shield did not deduct 6 gems: ' + prog.purse);
    if (!buyWare(prog, 'pip-bell') || prog.purse !== 6)
      failures.push('buying Pip bell did not deduct 8 gems: ' + prog.purse);
    if (buyWare(prog, 'pip-bell'))
      failures.push('capped ware bought twice');
    if (buyWare(prog, 'chain-ribbon') || prog.purse !== 6)
      failures.push('short purse buy not refused untouched: ' + prog.purse);
    prog.purse = 30;
    buyWare(prog, 'shears-pack'); buyWare(prog, 'lens-pack');
    buyWare(prog, 'boots-pack'); buyWare(prog, 'chain-ribbon');
    const shopper = newRun(buildLevel(LEVELS[0]), 'campaign');
    const baseTools = { ...shopper.tools };
    attachMarket(shopper, prog);
    if (shopper.tools.shears !== baseTools.shears + 2 ||
        shopper.tools.lens !== baseTools.lens + 2 ||
        shopper.tools.boots !== baseTools.boots + 2)
      failures.push('market packs did not fatten the pouch');
    if (!shopper.pipBell || shopper.shield !== 1 || shopper.chainSaver !== 1)
      failures.push('market wares not armed on the run');
    marketProof = Object.keys(prog.wares).length;
    // A bee parked on Wren stings through the shield: blocked.
    shopper.bees = [{ route: [[shopper.cellX, shopper.cellY],
      [shopper.cellX, shopper.cellY]], t: 0, dir: 1, speed: 0,
      x: shopper.px, y: shopper.py }];
    shopper.weatherStartIdx = 0; shopper.time = 0; // sunshower, not rain
    const evts = [];
    updateRun(shopper, 0.016, { dx: 0, dy: 0 }, evts);
    shieldProof = shopper.shield;
    if (!evts.includes('shield') || shopper.penalty !== 0 || shopper.hurts !== 0)
      failures.push('honey shield did not eat the sting: ' + evts.join(','));
    // The ribbon holds the chain through one backtrack, not two.
    const rib = newRun(buildLevel(LEVELS[0]), 'campaign');
    rib.seasonStartIdx = 1; rib.time = 0; // summer: backtracks break
    attachMarket(rib, { purse: 0, wares: { 'chain-ribbon': 1 } });
    rib.bloomChain = 9;
    bloomStep(rib, rib.level.start.x, rib.level.start.y, []);
    ribbonProof = rib.bloomChain;
    if (rib.bloomChain !== 9 || rib.chainSaver !== 0)
      failures.push('chain ribbon did not save the chain once');
    bloomStep(rib, rib.level.start.x, rib.level.start.y, []);
    if (rib.bloomChain !== 0)
      failures.push('chain ribbon saved the chain twice');
  }
  // Keeper letter proof: every maze hides its garden's envelope,
  // fetching it arms the carry leg, delivering it at the gate pays
  // festival points and floors the stars, and a banked letter is
  // never stamped new twice.
  let letterProof = 0, letterStepsProof = 0;
  {
    for (const def of LEVELS) {
      const lvl = buildLevel(def);
      if (!lvl.placed.some((p) => p.id === 'letter'))
        failures.push('level ' + def.n + ' hides no keeper letter');
    }
    const post = newRun(buildLevel(LEVELS[0]), 'campaign');
    attachLetters(post, []);
    const rep0 = letterReport(post);
    letterStepsProof = rep0.steps;
    if (rep0.stage !== 'find' || !(rep0.steps > 4))
      failures.push('letter errand not counted in steps: ' + JSON.stringify(rep0));
    enterCell(post, rep0.x, rep0.y, []);
    if (!post.letterCarried || letterReport(post).stage !== 'carry')
      failures.push('stepping on the envelope did not pick the letter up');
    post.time = 999; // a dawdling run: the errand alone floors 2 stars
    finishRun(post);
    letterProof = letterCount(post);
    if (!post.letterDelivered || !post.letterNew || post.letterPoints !== 750 ||
        post.stars < 2 || letterProof !== 1)
      failures.push('letter delivery did not pay/stamp/floor: ' +
        post.letterDelivered + ' ' + post.letterNew + ' ' + post.letterPoints +
        ' stars ' + post.stars);
    const again = newRun(buildLevel(LEVELS[0]), 'campaign');
    attachLetters(again, ['poppy-letter']);
    again.letterCarried = true;
    finishRun(again);
    if (!again.letterDelivered || again.letterNew || letterCount(again) !== 1)
      failures.push('banked letter stamped new twice');
  }
  // Butterfly parade proof: every maze hides four cocoons,
  // stepping on one hatches it into the parade for festival
  // points, the wing flutters after Wren's ribbon and pollinates
  // unbloomed ground into bloom and chart, and freeing all four
  // floors a dawdling finish at two stars with kinds counted.
  let paradeProof = 0, pollinatedProof = 0;
  {
    for (const def of LEVELS) {
      const lvl = buildLevel(def);
      const cocoons = lvl.placed.filter((p) => p.id === 'cocoon');
      if (cocoons.length !== 4)
        failures.push('level ' + def.n + ' hides ' + cocoons.length + ' cocoons');
    }
    const parade = newRun(buildLevel(LEVELS[0]), 'campaign');
    attachButterflies(parade, []);
    const cocoon = [...parade.items.values()].find((it) => it.id === 'cocoon');
    enterCell(parade, cocoon.x, cocoon.y, []);
    if (parade.butterflies.length !== 1 || parade.butterflyPoints !== 150)
      failures.push('cocoon did not hatch into the parade: ' +
        parade.butterflies.length + ' wings, ' + parade.butterflyPoints + ' points');
    // Walk a ribbon away from the cocoon; the wing follows it.
    // Wren stands at the solution cell farthest from the cocoon,
    // the trail the true path between them.
    const [wx, wy] = parade.level.solution.reduce((far, [x, y]) =>
      Math.hypot(x - cocoon.x, y - cocoon.y) >
      Math.hypot(far[0] - cocoon.x, far[1] - cocoon.y) ? [x, y] : far,
      parade.level.solution[0]);
    parade.pathTrail = bfsPath(parade.level.maze, cocoon.x, cocoon.y, wx, wy, null)
      .map(([x, y]) => [x, y]);
    parade.px = wx; parade.py = wy; parade.cellX = wx; parade.cellY = wy;
    const before = Math.hypot(parade.butterflies[0].x - wx, parade.butterflies[0].y - wy);
    for (let i = 0; i < 30 * 6; i++) updateButterflies(parade, 1 / 30, null);
    const after = Math.hypot(parade.butterflies[0].x - wx, parade.butterflies[0].y - wy);
    if (!(after < before && after < 6))
      failures.push('butterfly did not flutter after Wren: ' + before + ' -> ' + after);
    pollinatedProof = parade.pollinated;
    if (!(pollinatedProof > 0))
      failures.push('parade pollinated nothing in 6 seconds');
    // Free the rest and dawdle home: the parade floors the stars.
    for (const item of [...parade.items.values()])
      if (item.id === 'cocoon') freeButterfly(parade, item.x, item.y, null);
    paradeProof = parade.butterflies.length;
    parade.time = 999;
    finishRun(parade);
    if (paradeProof !== 4 || parade.stars < 2 ||
        butterflyKindCount(parade) !== 4)
      failures.push('full parade did not floor/count: ' + paradeProof +
        ' wings, stars ' + parade.stars + ', kinds ' + butterflyKindCount(parade));
  }
  // Maze Studio proof: the canvas opens solvable, painting a
  // hedge wall across the only corridor seals it (and the solver
  // says so), clearing it reopens the design, the share code
  // round-trips the whole maze, and a playtest run walks the
  // player's own design home to the golden gate.
  let studioParProof = 0, studioSealedProof = 0;
  {
    const studio = newStudio(121217);
    const rep0 = studioReport(studio);
    studioParProof = rep0.par;
    if (!rep0.solvable || rep0.par < 12)
      failures.push('studio canvas does not open solvable, par ' + rep0.par);
    // Wall off the gate: hedge every path neighbour of the exit.
    studio.brush = 'hedge';
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      studioPaint(studio, studio.exit.x + dx, studio.exit.y + dy);
    if (studioReport(studio).solvable)
      failures.push('studio solver missed a sealed gate');
    else studioSealedProof = 1;
    studio.brush = 'path';
    studioPaint(studio, studio.exit.x - 1, studio.exit.y);
    studioPaint(studio, studio.exit.x, studio.exit.y - 1);
    if (!studioReport(studio).solvable)
      failures.push('studio design did not reopen');
    // Share code round-trip: same grid, start, gate, plantings.
    const code = studioCode(studio);
    const back = studioFromCode(code);
    if (!back || studioCode(back) !== code ||
        studioReport(back).par !== studioReport(studio).par)
      failures.push('studio share code did not round-trip');
    // Playtest: click-walk the player's design home.
    const play = newRun(buildStudioLevel(studio), 'studio');
    play.clickPath = play.level.solution.slice(1);
    let pticks = 0;
    while (!play.finished && pticks < 30000) {
      // A breathing vine gate may bar the clicked route for a few
      // seconds; re-click the way home as a player would.
      if (pticks % 600 === 599) {
        const route = bfsPath(play.level.maze, play.cellX, play.cellY,
          play.level.exit.x, play.level.exit.y, null);
        if (route) play.clickPath = route.slice(1);
      }
      updateRun(play, 1 / 60, null, []);
      pticks++;
    }
    if (!play.finished) failures.push('studio playtest never reached the gate');
    if (!play.level.placed.some((p) => p.id === 'letter'))
      failures.push('studio maze hides no keeper letter');
  }
  // Grand Atlas proof: all 48 nodes sit on the parchment, none
  // overlapping, the serpentine path stepping one garden at a time.
  const nodeKeys = new Set();
  for (const def of LEVELS) {
    const p = atlasNodePos(def.n);
    if (p.x < 60 || p.x > 1220 || p.y < 160 || p.y > 640)
      failures.push('atlas node ' + def.n + ' off the parchment');
    const k = Math.round(p.x) + ',' + Math.round(p.y);
    if (nodeKeys.has(k)) failures.push('atlas node ' + def.n + ' overlaps another');
    nodeKeys.add(k);
    if (def.n > 1) {
      const q = atlasNodePos(def.n - 1);
      if (Math.hypot(p.x - q.x, p.y - q.y) > 130)
        failures.push('atlas path jumps at node ' + def.n);
    }
  }
  document.title = failures.length
    ? 'selftest FAIL ' + failures.join(' | ')
    : 'selftest ok ' + COUNTS.levels + ' levels pars ' + Math.min(...pars) + '-' + Math.max(...pars) +
      ' walkTicks ' + ticks + ' steps ' + run.steps + ' stars ' + run.stars +
      ' raceWonBy ' + race.raceGapSteps + ' keeperHomeTicks ' + keeperTicks +
      ' hedgeShifts ' + shifty.shiftCount + ' forecastTicks ' + forecastSeen +
      ' atlasNodes ' + nodeKeys.size +
      ' kingCatchTicks ' + kingCatchTicks + ' kingEscapeTicks ' + kingEscapeTicks +
      ' bloomCells ' + run.bloomed.size + ' bloomPct ' + bloomPercent(run) +
      ' bestChain ' + run.bestChain + ' bloomPoints ' + run.bloomPoints +
      ' seasonTurns ' + seasonTurns +
      ' pipFinds ' + pipFinds + ' pipCharted ' + pipCharted +
      ' toolUses ' + toolUses +
      ' ghostGap ' + ghostGap + ' ghostDelta ' + ghostDelta +
      ' weatherTurns ' + weatherTurnsProof +
      ' rainbowCharted ' + rainbowChartedProof +
      ' weatherPoints ' + weatherPointsProof +
      ' medalProof ' + medalProof + ' wrongTurns ' + wrongProof +
      ' cleanMedal ' + cleanProof +
      ' marketWares ' + marketProof + ' shieldLeft ' + shieldProof +
      ' ribbonChain ' + ribbonProof +
      ' letters ' + letterProof + ' letterSteps ' + letterStepsProof +
      ' parade ' + paradeProof + ' pollinated ' + pollinatedProof +
      ' studioPar ' + studioParProof + ' studioSealed ' + studioSealedProof;
}

// ---- input -------------------------------------------------------------
const held = new Set();
const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
const TOOL_KEYS = { Digit1: 'shears', Digit2: 'lens', Digit3: 'boots' };
addEventListener('keydown', (e) => {
  if (KEY_DIRS[e.code]) { held.add(e.code); e.preventDefault(); }
  if (TOOL_KEYS[e.code] && state.screen === 'play' && !state.paused) {
    const events = [];
    useTool(state.run, TOOL_KEYS[e.code], events);
    for (const ev of events) playEvent(ev);
    e.preventDefault();
  }
  if (e.code === 'KeyM') setMuted(!isMuted());
  if (e.code === 'KeyR' && state.screen === 'play') startLevel(state.levelNum, state.mode);
  if (e.code === 'Escape') {
    if (state.screen === 'play') state.paused = !state.paused;
    else state.screen = 'title';
  }
  if (e.code === 'Enter' && state.screen === 'title') startLevel(Math.min(state.progress.unlocked, LEVELS.length), 'campaign');
});
addEventListener('keyup', (e) => held.delete(e.code));

function heldDirection() {
  for (const code of held) {
    const [dx, dy] = KEY_DIRS[code];
    return { dx, dy };
  }
  return null;
}

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

function studioCellAt(p) {
  const { cell, ox, oy } = studioGeometry(state.studio);
  const gx = Math.floor((p.x - ox) / cell), gy = Math.floor((p.y - oy) / cell);
  if (gx < 0 || gy < 0 || gx >= state.studio.w || gy >= state.studio.h) return null;
  return [gx, gy];
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  const hit = state.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  state.hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
  // Drag-painting in the studio: hedge and path strokes sweep.
  if (state.painting && state.screen === 'studio') {
    const c = studioCellAt(p);
    if (c && studioPaint(state.studio, c[0], c[1])) playEvent('click');
  }
});
canvas.addEventListener('mousedown', (e) => {
  if (state.screen !== 'studio') return;
  const p = canvasPos(e);
  const hit = state.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (!hit && studioCellAt(p)) state.painting = true;
});
addEventListener('mouseup', () => { state.painting = false; });

canvas.addEventListener('click', (e) => {
  const p = canvasPos(e);
  const hit = state.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { playEvent('click'); pressButton(hit.id); return; }
  if (state.screen === 'studio') {
    const c = studioCellAt(p);
    if (c && studioPaint(state.studio, c[0], c[1])) playEvent('click');
    return;
  }
  if (state.screen !== 'play' || state.paused) return;
  // Clicking a panel tool chip fires it, same as keys 1/2/3 (chip
  // geometry mirrors drawPanel in render.js).
  for (let i = 0; i < TOOLS.length; i++) {
    const chipX = PANEL.x + TOOL_CHIP.x, chipY = PANEL.y + TOOL_CHIP.y + i * (TOOL_CHIP.h + TOOL_CHIP.gap);
    if (p.x >= chipX && p.x <= chipX + TOOL_CHIP.w && p.y >= chipY && p.y <= chipY + TOOL_CHIP.h) {
      const events = [];
      useTool(state.run, TOOLS[i].id, events);
      for (const ev of events) playEvent(ev);
      return;
    }
  }
  // Click a path cell: BFS route there, respecting shut gates.
  const run = state.run;
  const { cell, ox, oy } = mazeGeometry(run);
  const gx = Math.floor((p.x - ox) / cell), gy = Math.floor((p.y - oy) / cell);
  if (gx < 0 || gy < 0 || gx >= run.level.maze.w || gy >= run.level.maze.h) return;
  if (run.level.maze.grid[gy][gx] === 1) return;
  const blocked = new Set();
  for (const item of run.items.values()) {
    if ((item.id === 'locked' && !item.open) ||
        (item.id === 'pond' && !item.bridged && seasonOf(run).id !== 'winter') ||
        (item.id === 'fake' && !item.revealed)) blocked.add(key(item.x, item.y));
  }
  const path = bfsPath(run.level.maze, run.cellX, run.cellY, gx, gy, blocked);
  if (path && path.length > 1) run.clickPath = path.slice(1);
});

function pressButton(id) {
  if (id === 'campaign') startLevel(Math.min(state.progress.unlocked, LEVELS.length), 'campaign');
  else if (id === 'rival') startRival();
  else if (id === 'daily') startDaily();
  else if (id === 'trial') startTrial();
  else if (id === 'levels') state.screen = 'levels';
  else if (id === 'codex') state.screen = 'codex';
  else if (id === 'studio') state.screen = 'studio';
  else if (id.startsWith('brush:')) state.studio.brush = id.slice(6);
  else if (id === 'studio-play') startStudio();
  else if (id === 'studio-new') {
    state.studioSeed += 7919;
    state.studio = newStudio(state.studioSeed);
  }
  else if (id === 'back') state.screen = 'title';
  else if (id === 'resume') state.paused = false;
  else if (id === 'quit') { state.paused = false; state.screen = 'title'; }
  else if (id === 'replay') {
    if (state.mode === 'studio') startStudio();
    else startLevel(state.levelNum, state.mode);
  } else if (id === 'next') {
    if (state.mode === 'studio') {
      state.screen = 'studio'; // back to the canvas to paint again
    } else if (state.mode === 'trial') {
      state.trialDepth++;
      state.trialClock = state.run.finalTime || state.run.time;
      startLevel(Math.min(LEVELS.length, 9 + state.trialDepth * 3), 'trial');
    } else if (state.levelNum >= LEVELS.length) {
      state.screen = 'levels'; // campaign complete: back to the atlas
    } else {
      startLevel(state.levelNum + 1, state.mode);
    }
  } else if (id.startsWith('level:')) {
    startLevel(Number(id.slice(6)), 'campaign');
  } else if (id.startsWith('ware:')) {
    // The festival market strip under the atlas: click a ware to
    // buy it with banked gems; a refused buy (short purse, ware
    // capped) just leaves the purse as it was.
    if (buyWare(state.progress, id.slice(5))) {
      playEvent('coin');
      saveProgress();
    }
  }
}

function onWin() {
  const run = state.run;
  // Loop closure (gen 36): every real finish banks its stars, best
  // time and unlock — campaign, rival race and daily alike — and
  // remembers what it just opened for the finish card's saved
  // strip. Trial and studio stay unbanked by design.
  run.justUnlocked = 0;
  if (state.mode !== 'trial' && state.mode !== 'studio') {
    const n = state.levelNum;
    state.progress.stars[n] = Math.max(state.progress.stars[n] || 0, run.stars);
    const best = state.progress.best[n];
    if (!best || run.finalTime < best) state.progress.best[n] = Math.round(run.finalTime * 10) / 10;
    const before = state.progress.unlocked;
    state.progress.unlocked = Math.max(state.progress.unlocked, Math.min(LEVELS.length, n + 1));
    if (state.progress.unlocked > before) run.justUnlocked = state.progress.unlocked;
  }
  // Record the ghost: the fastest finish on a maze becomes the
  // opponent on its next replay, route and pace exactly as run.
  if (state.mode !== 'trial') {
    if (!state.progress.ghosts) state.progress.ghosts = {};
    const saved = state.progress.ghosts[state.levelNum];
    if (state.mode !== 'studio' && (!saved || run.finalTime < saved.duration)) {
      state.progress.ghosts[state.levelNum] = {
        duration: Math.round(run.finalTime * 100) / 100,
        route: run.record,
      };
    }
    // The gems gathered bank into the market purse at the gate.
    if (state.progress.purse == null) state.progress.purse = 0;
    run.purseBanked = run.gems;
    state.progress.purse += run.gems;
    run.purse = state.progress.purse;
    // Bank the festival medals this run earned beside the stars.
    if (!state.progress.medals) state.progress.medals = [];
    for (const id of run.medalsEarned)
      if (!state.progress.medals.includes(id)) state.progress.medals.push(id);
    // A delivered keeper letter stamps her atlas row gold for good.
    if (!state.progress.letters) state.progress.letters = [];
    if (run.letterDelivered && run.letter &&
        !state.progress.letters.includes(run.letter.id))
      state.progress.letters.push(run.letter.id);
    // Butterfly kinds freed this run join the gathered parade.
    if (!state.progress.butterflies) state.progress.butterflies = [];
    for (const wing of run.butterflies) {
      const id = BUTTERFLIES[wing.kind].id;
      if (!state.progress.butterflies.includes(id))
        state.progress.butterflies.push(id);
    }
    saveProgress();
  }
  state.screen = 'win';
}

// ---- main loop -----------------------------------------------------------
let last = performance.now();
function draw(t) { drawGame(ctx, state, t); }
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.screen === 'play' && !state.paused) {
    const events = [];
    updateRun(state.run, dt, heldDirection(), events);
    for (const ev of events) playEvent(ev);
    if (state.run.finished) onWin();
  }
  draw(now / 1000);
  requestAnimationFrame(frame);
}

if (params.has('shot')) {
  applyShot(Number(params.get('shot')));
} else if (params.get('play') === 'selftest') {
  selfTest();
  draw(0);
} else {
  requestAnimationFrame(frame);
}

// Exposed for debugging in the browser console; not used by the game.
window.BLOOMWARD = { state, LEVELS, THEMES, startLevel };
