// ROLE: seeded maze generation and the BFS solver robot. Recursive
// backtracker carves the hedge, a braid pass knocks extra loops so a
// wrong turn can recover, and breadth-first search proves every one
// of the 48 levels solvable and measures its par before it ships.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const key = (x, y) => x + ',' + y;

// Grid of cells: 1 = hedge wall, 0 = path. Odd coordinates are rooms.
export function generateMaze(w, h, seed, braid) {
  const rng = makeRng(seed);
  const grid = Array.from({ length: h }, () => new Array(w).fill(1));
  const stack = [[1, 1]];
  grid[1][1] = 0;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = dirs
      .map(([dx, dy]) => [cx + dx, cy + dy, cx + dx / 2, cy + dy / 2])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && grid[ny][nx] === 1);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, wx, wy] = options[Math.floor(rng() * options.length)];
    grid[wy][wx] = 0;
    grid[ny][nx] = 0;
    stack.push([nx, ny]);
  }
  // Braid: open some walls between two paths so routes can loop.
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (grid[y][x] !== 1) continue;
      const horiz = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
      const vert = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
      if ((horiz || vert) && rng() < braid) grid[y][x] = 0;
    }
  }
  return { grid, w, h, rng };
}

// Breadth-first search over path cells. `blocked` is a Set of "x,y"
// extra walls (locked gates, ponds) the solver must route around.
export function bfsPath(maze, sx, sy, tx, ty, blocked) {
  const { grid, w, h } = maze;
  const prev = new Map();
  const seen = new Set([key(sx, sy)]);
  const queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) {
      const path = [[x, y]];
      let cur = key(x, y);
      while (prev.has(cur)) {
        cur = prev.get(cur);
        const [px, py] = cur.split(',').map(Number);
        path.push([px, py]);
      }
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny][nx] === 1) continue;
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      if (blocked && blocked.has(k) && !(nx === tx && ny === ty)) continue;
      seen.add(k);
      prev.set(k, key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}

export function bfsDistances(maze, sx, sy, blocked) {
  const { grid, w, h } = maze;
  const dist = new Map([[key(sx, sy), 0]]);
  const queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    const d = dist.get(key(x, y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny][nx] === 1) continue;
      const k = key(nx, ny);
      if (dist.has(k)) continue;
      if (blocked && blocked.has(k)) continue;
      dist.set(k, d + 1);
      queue.push([nx, ny]);
    }
  }
  return dist;
}

// The solver robot: proves a level solvable with its gates shut, by
// checking the key and the bridge switch are reachable before their
// gate, and the exit is reachable once they are used.
export function verifyLevel(level, maze, placed) {
  const start = [1, 1];
  const exit = [maze.w - 2, maze.h - 2];
  const shut = new Set();
  for (const p of placed) {
    if (p.id === 'locked' || p.id === 'pond') shut.add(key(p.x, p.y));
  }
  const reach = bfsDistances(maze, start[0], start[1], shut);
  const problems = [];
  // Sequential proof: collect reachable keys/switches, open their
  // gates, repeat. Every token must be collectable in some order and
  // the exit must open up by the end.
  const stillShut = new Set(shut);
  const tokens = placed.filter((p) => p.id === 'key' || p.id === 'switch');
  const collected = new Set();
  let progressed = true;
  while (progressed) {
    progressed = false;
    const now = bfsDistances(maze, start[0], start[1], stillShut);
    for (const tok of tokens) {
      const tk = key(tok.x, tok.y);
      if (!collected.has(tk) && now.has(tk)) {
        collected.add(tk);
        progressed = true;
        // One token opens one gate of its kind.
        const gateId = tok.id === 'key' ? 'locked' : 'pond';
        for (const p of placed) {
          if (p.id === gateId && stillShut.has(key(p.x, p.y))) {
            stillShut.delete(key(p.x, p.y));
            break;
          }
        }
      }
    }
  }
  for (const tok of tokens) {
    if (!collected.has(key(tok.x, tok.y))) problems.push(tok.id + ' unreachable');
  }
  const finalReach = bfsDistances(maze, start[0], start[1], stillShut);
  if (!finalReach.has(key(exit[0], exit[1]))) problems.push('exit sealed after tokens');
  const open = bfsPath(maze, start[0], start[1], exit[0], exit[1], null);
  if (!open) problems.push('exit unreachable');
  if (shut.size && reach.has(key(exit[0], exit[1]))) {
    // A gate that can be walked around is decoration, not a gate.
    problems.push('gate bypassable');
  }
  return { ok: problems.length === 0, problems, par: open ? open.length - 1 : 0 };
}
