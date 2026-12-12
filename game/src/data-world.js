// ROLE: the garden atlas — 6 themed gardens, 48 seeded levels, 12 traps,
// 4 treasures, 3 active tools (shears that cut a hedge shortcut, a
// lens that pings the atlas wide, boots that dash — charge-counted,
// key-bound, carried from the first maze), 6 rival keepers, 6 keeper
// finales, 1 Hedge King, 4 turning seasons, 4 weathers rolling over
// the garden (sunshower, rain, rainbow, breeze — each a real rule),
// 1 robin scout and 1 best
// ghost (Wren's own fastest finish, recorded cell by cell and raced
// again on every replay), all as
// data tables the
// engine and the
// screenshot banners count from. BLOOMWARD is a living hedge maze
// that blooms where Wren walks, under a sky that turns with the year:
// every new path cell she steps on flowers under her boots, consecutive
// new ground builds a bloom chain that backtracking breaks, and the
// run is counted in bloom percent and best chain alongside time and
// steps. The hedges breathe, vine gates open and close on a heartbeat,
// and every 16 seconds the hedge itself shifts — one wall opens or
// grows shut, forecast in amber 5 seconds ahead — while Wren races the
// clock, or the garden's own keeper, to the golden gate in every level.
// Each garden's eighth maze is its keeper's finale, raced head to head
// even in the campaign; in the last maze the Hedge King himself
// hunts Wren down the paths, and being caught costs 10 seconds.

export const GAME_NAME = 'BLOOMWARD';
export const GAME_TAGLINE = 'the maze that blooms where you walk';

// Six gardens, eight levels each. Every garden re-skins the hedge, the
// path, the sky and the flowers, and leans on its own trap mix.
export const THEMES = [
  { id: 'spring', name: 'Spring Bloom', sky: ['#bfe8ff', '#eafbe7'], hedgeTop: '#57b84c', hedgeSide: '#2e7d32', hedgeDark: '#1e5c24',
    path: '#f3e5c0', pathAlt: '#ecd9ae', flower: ['#ff7eb6', '#ffd166', '#ffffff'], accent: '#ff7eb6', trapBias: ['thorn', 'mud', 'spring'] },
  { id: 'summer', name: 'Summer Hedge', sky: ['#8fd8ff', '#dff7d8'], hedgeTop: '#3fa34d', hedgeSide: '#256b34', hedgeDark: '#174d24',
    path: '#f7e8bd', pathAlt: '#efdcab', flower: ['#ffb703', '#fb7185', '#ffffff'], accent: '#ffb703', trapBias: ['bee', 'thorn', 'gust'] },
  { id: 'orchard', name: 'Autumn Orchard', sky: ['#ffd9a0', '#fff1d6'], hedgeTop: '#c96f2e', hedgeSide: '#96501f', hedgeDark: '#6e3a14',
    path: '#f6dfba', pathAlt: '#eccd9c', flower: ['#e63946', '#f4a261', '#ffe8a3'], accent: '#e63946', trapBias: ['snare', 'mud', 'fake'] },
  { id: 'winter', name: 'Winter Pine', sky: ['#cfe9ff', '#f4fbff'], hedgeTop: '#2f6f5e', hedgeSide: '#1f4d40', hedgeDark: '#14362c',
    path: '#eef6fb', pathAlt: '#ddebf5', flower: ['#ffffff', '#a8dadc', '#ffd166'], accent: '#4cc9f0', trapBias: ['ice', 'gust', 'thorn'] },
  { id: 'glass', name: 'Glasshouse', sky: ['#d8f3dc', '#fefae0'], hedgeTop: '#40916c', hedgeSide: '#2d6a4f', hedgeDark: '#1b4332',
    path: '#f1e9d2', pathAlt: '#e6dcbc', flower: ['#ef476f', '#06d6a0', '#ffd166'], accent: '#06d6a0', trapBias: ['portal', 'pond', 'vine'] },
  { id: 'sunset', name: 'Sunset Terrace', sky: ['#ffb4a2', '#ffe5d9'], hedgeTop: '#6a994e', hedgeSide: '#486b34', hedgeDark: '#2f4a22',
    path: '#f9e2c0', pathAlt: '#f0d3a6', flower: ['#ff5d8f', '#ffb703', '#ffffff'], accent: '#ff5d8f', trapBias: ['bee', 'vine', 'locked'] },
];

// 48 levels: size, seed, braid (extra loops), trap and treasure budgets.
// Difficulty grows by size first, then by traps that tax the clock.
export const LEVELS = [];
for (let t = 0; t < THEMES.length; t++) {
  for (let i = 0; i < 8; i++) {
    const n = t * 8 + i + 1;
    LEVELS.push({
      n,
      theme: t,
      name: THEMES[t].name + ' ' + (i + 1),
      w: 15 + Math.min(12, Math.floor((n - 1) / 4) * 2),
      h: 11 + Math.min(8, Math.floor((n - 1) / 6) * 2),
      seed: 121200 + n * 7919,
      braid: 0.04 + Math.min(0.14, n * 0.003),
      traps: 2 + Math.floor(n / 5),
      gems: 6 + Math.floor(n / 4),
      keys: n >= 9 ? (n >= 33 ? 2 : 1) : 0,
      bees: n >= 13 ? Math.min(4, 1 + Math.floor(n / 14)) : 0,
    });
  }
}

// The 12 traps and gates. Each one taxes a wrong turn differently:
// time, speed, direction or certainty. All are drawn with one icon
// language so a screenshot reads at a glance.
export const TRAPS = [
  { id: 'thorn',   name: 'Thorn Patch',  icon: 'thorn',   blurb: 'Brambles bite: +3s on the clock.' },
  { id: 'mud',     name: 'Mud Slick',    icon: 'mud',     blurb: 'Sticky mud halves your pace.' },
  { id: 'ice',     name: 'Ice Sheet',    icon: 'ice',     blurb: 'You slide until the hedge stops you.' },
  { id: 'spring',  name: 'Spring Pad',   icon: 'spring',  blurb: 'A mushroom bounce dashes you forward.' },
  { id: 'portal',  name: 'Flower Rings', icon: 'portal',  blurb: 'Step in one ring, bloom out of its twin.' },
  { id: 'vine',    name: 'Vine Gate',    icon: 'vine',    blurb: 'Living vines open and close on a heartbeat.' },
  { id: 'locked',  name: 'Brass Gate',   icon: 'locked',  blurb: 'Locked. A brass key somewhere opens it.' },
  { id: 'fake',    name: 'Painted Gate', icon: 'fake',    blurb: 'A painted exit. Bonk: +2s, and it shows.' },
  { id: 'bee',     name: 'Guard Bee',    icon: 'bee',     blurb: 'Patrols the paths. A sting costs +5s.' },
  { id: 'pond',    name: 'Pond Crossing', icon: 'pond',   blurb: 'Deep water until the bridge switch is thrown.' },
  { id: 'gust',    name: 'Gust Tile',    icon: 'gust',    blurb: 'A crosswind shoves you one cell sideways.' },
  { id: 'snare',   name: 'Root Snare',   icon: 'snare',   blurb: 'Roots hold you while the clock runs.' },
];

// 4 treasures counted on every run, plus 3 active tools Wren fires
// herself: every run starts with a small toolkit in the pouch, tool
// pickups in the deeper gardens refill the charges, and the panel
// chips count the charges beside the key that spends them. Shears
// cut one hedge cell into a shortcut arch (or snip a shut vine gate
// on contact), the lens pings the atlas open in a wide ring, and the
// boots dash — bee-proof while the dash lasts. Uses are counted on
// the finish card, so a clever cut is part of the timed run.
export const TREASURES = [
  { id: 'gem',   name: 'Sun Gem',    blurb: 'Counted. Star rating loves a full pouch.' },
  { id: 'key',   name: 'Brass Key',  blurb: 'Opens one brass gate.' },
  { id: 'seed',  name: 'Star Seed',  blurb: 'Rare. Worth three gems at the gate.' },
  { id: 'clover', name: 'Clover Heart', blurb: 'Knocks 5 seconds off the clock.' },
];
export const TOOLS = [
  { id: 'shears', name: 'Hedge Shears', key: '1', verb: 'CUT', start: 1, refill: 2,
    blurb: 'Press 1 facing a hedge: snip it into a shortcut arch. Also cuts vine gates.' },
  { id: 'lens',   name: 'Map Lens',     key: '2', verb: 'PING', start: 1, refill: 2,
    blurb: 'Press 2: ping the atlas open in a wide ring around Wren.' },
  { id: 'boots',  name: 'Swift Boots',  key: '3', verb: 'DASH', start: 2, refill: 3,
    blurb: 'Press 3: dash at double pace, bee-proof. Finding boots adds +40% pace too.' },
];
// The lens ping charts this far (Manhattan) around Wren; the boot
// dash lasts this long at this pace multiple.
export const TOOLKIT = { pingRadius: 8, dashSeconds: 1.1, dashPace: 2.15 };

export const MODES = [
  { id: 'campaign', name: 'Campaign', blurb: '48 levels across 6 gardens, stars saved.' },
  { id: 'daily',    name: 'Daily Maze', blurb: 'One seeded maze a day, same for everyone.' },
  { id: 'trial',    name: 'Time Trial', blurb: 'Endless mazes, each bigger, clock keeps counting.' },
  { id: 'rival',    name: 'Rival Race', blurb: 'Race the garden keeper to the golden gate.' },
];

// The 6 rival keepers, one per garden. In Rival Race the keeper runs
// the true route beside you — unlocking brass gates, bridging ponds,
// snipping vines — at a pace that quickens garden by garden. Their
// colours and hats are drawn from this table, never hand-typed.
export const RIVALS = [
  { name: 'Poppy',   title: 'Keeper of Spring Bloom',    body: '#e75480', hat: '#ffd166', scarf: '#fff3b0', pace: 0.92,
    blurb: 'Cheerful, easily distracted by blossom.' },
  { name: 'Bramble', title: 'Keeper of Summer Hedge',    body: '#7b2cbf', hat: '#3a0ca3', scarf: '#ffd60a', pace: 1.0,
    blurb: 'Knows every shortcut. Smug about it.' },
  { name: 'Cider',   title: 'Keeper of Autumn Orchard',  body: '#b5651d', hat: '#6e3a14', scarf: '#ffe8a3', pace: 1.05,
    blurb: 'Runs on orchard wind and spite.' },
  { name: 'Frost',   title: 'Keeper of Winter Pine',     body: '#4361ee', hat: '#caf0f8', scarf: '#ffffff', pace: 1.1,
    blurb: 'Glides the ice sheets like they are roads.' },
  { name: 'Fern',    title: 'Keeper of the Glasshouse',  body: '#12805c', hat: '#064e3b', scarf: '#a7f3d0', pace: 1.15,
    blurb: 'Grew half these hedges. Hears them breathe.' },
  { name: 'Ember',   title: 'Keeper of Sunset Terrace',  body: '#d90429', hat: '#370617', scarf: '#ffb703', pace: 1.2,
    blurb: 'The last keeper. Nobody has beaten her home.' },
];

// Every garden ends in a finale: its eighth maze, where the keeper
// races Wren home even in the campaign — and the campaign's last
// maze belongs to the Hedge King, the hedge itself grown a crown.
// He does not race to the gate; he hunts Wren along the true paths
// by BFS, replanning as the hedge shifts, at a pace just under her
// run. A catch costs 10 seconds and sends him back to his throne
// stunned, so the finale is a chase you can always still win.
export const FINALE_LEVELS = LEVELS.filter((l) => l.n % 8 === 0).map((l) => l.n);
export const HEDGE_KING = {
  name: 'The Hedge King', short: 'HEDGE KING',
  body: '#14532d', robe: '#3b0764', crown: '#ffd60a', beard: '#f8fafc',
  pace: 3.55, // cells per second; Wren runs 4.6, but she must detour
  headStart: 6, // seconds before he leaves his throne
  catchPenalty: 10, stunAfterCatch: 5,
  blurb: 'The hedge grew a crown. He is behind you.',
};

// The living hedge shifts on a clock: every period seconds one wall
// cell opens into a flower arch or one path cell grows shut, always
// forecast in amber `forecast` seconds ahead and solver-checked so
// the gate, the keys and every treasure stay reachable.
export const HEDGE_SHIFT = { period: 16, forecast: 5 };

// The bloom chain: every path cell Wren steps on for the first time
// flowers under her boots and lengthens the chain; stepping back onto
// ground she has already bloomed breaks it. Each new cell scores
// base × the current chain, so a long unbroken run through new garden
// is worth far more than pacing a corridor. Milestones sing.
export const BLOOM = {
  base: 5,
  chainCap: 20, // points per cell stop growing past a ×20 chain
  milestones: [10, 20, 30, 40, 50, 60],
  starFloorPercent: 40, // blooming 40% of the garden floors the finish at 2 stars
};

// The four seasons turn over every maze, one every SEASON_PERIOD
// seconds, starting from the garden's own season. Each season is a
// real rule, not a re-skin: spring holds the bloom chain through a
// backtrack and pays double bloom points; summer quickens Wren's
// boots and the guard bees alike; autumn leaves fall wide and the
// chart fills from further off; winter freezes the ponds walkable,
// slows the bees and puts the shifting hedge to sleep. The panel
// season wheel counts down to the next turn, so the run is timed
// against the year as well as the clock.
export const SEASON_PERIOD = 20;
export const SEASONS = [
  { id: 'spring', name: 'SPRING', icon: '✿', color: '#e75480', wash: 'rgba(255,140,190,0.08)',
    blurb: 'chain holds · ×2' },
  { id: 'summer', name: 'SUMMER', icon: '☀', color: '#e08a00', wash: 'rgba(255,190,60,0.11)',
    blurb: 'Wren +15% · bees +30%' },
  { id: 'autumn', name: 'AUTUMN', icon: '◆', color: '#d35400', wash: 'rgba(240,120,40,0.13)',
    blurb: 'leaves chart wider' },
  { id: 'winter', name: 'WINTER', icon: '❄', color: '#2471a3', wash: 'rgba(120,180,240,0.15)',
    blurb: 'ponds frozen' },
];
// Which season each garden starts in (THEMES order); the year turns
// on from there, so a long run sees the whole wheel go round.
export const GARDEN_SEASON = [0, 1, 2, 3, 0, 2];

// The weather rolls over the seasons: a new front every
// WEATHER_PERIOD seconds — sunshower, rain, rainbow, breeze — each
// one a real rule the panel counts down to. A sunshower pays double
// points for every treasure gathered while it lasts; rain grounds
// the guard bees (they shelter, slow and stingless, under the
// leaves); a rainbow arcs over the maze to the most useful unfound
// treasure and inks the chart around it, and finishing under one
// floors the stars; a breeze carries Pip half again as fast and
// quickens Wren's boots. The sky is a second clock over the run,
// beside the turning year.
export const WEATHER_PERIOD = 18;
export const WEATHERS = [
  { id: 'sunshower', name: 'SUNSHOWER', icon: '☀', color: '#e08a00',
    wash: 'rgba(255,205,80,0.10)', blurb: 'treasures ×2' },
  { id: 'rain', name: 'RAIN', icon: '☂', color: '#2471a3',
    wash: 'rgba(90,140,200,0.14)', blurb: 'bees grounded' },
  { id: 'rainbow', name: 'RAINBOW', icon: '◠', color: '#c2185b',
    wash: 'rgba(255,170,210,0.08)', blurb: 'arc marks treasure' },
  { id: 'breeze', name: 'BREEZE', icon: '≈', color: '#12805c',
    wash: 'rgba(140,230,190,0.09)', blurb: 'Pip +50% · Wren +10%' },
];
// Which weather each garden opens under (THEMES order); fronts roll
// on from there, so a long run is rained on, blown about and
// rainbowed in turn.
export const GARDEN_WEATHER = [0, 3, 0, 1, 0, 3];

// Pip the robin scout: Wren's companion on every run. He flies over
// the hedges to the most useful thing she has not found yet — a brass
// key before a star seed before a sun gem, the golden gate last —
// charting the atlas in a ring around his flight, perches on the
// find and chirps, then flutters back to her shoulder for the next
// errand. Finds and charted cells are counted on the panel and the
// finish card, so the map fills from two pairs of eyes.
export const PIP = {
  name: 'Pip', title: 'the robin scout',
  body: '#8a5a33', wing: '#5d3a1a', breast: '#e63946', belly: '#fff3e0',
  speed: 5.6, // cells per second, over the hedges
  chartRadius: 2, // atlas cells inked around his flight
  perchSeconds: 2.2,
  findPoints: 25,
  starFloorFinds: 4, // four finds floor the finish at two stars
};

// Your Ghost: Wren's own best finish on a maze, recorded cell by
// cell with the clock, saved beside her stars, and raced again on
// every replay — a translucent cyan Wren running the exact route
// and pace of that best run, dashed trail behind her, the panel
// counting the gap in steps to the gate. Beat her home and the
// finish floors at two stars and the ghost is re-recorded faster,
// so the opponent on every maze is always the best you have been.
export const GHOST = {
  name: 'Your Ghost', short: 'GHOST',
  body: '#22d3ee', deep: '#0e7490', pale: '#cffafe',
  starFloor: 2, // beating your ghost home floors the finish at 2 stars
  blurb: 'Your best run, running beside you. Beat yourself home.',
};

// Counts recounted from the tables above; the title, the banners and
// the dossier outline all read these, never a hand-typed number.
export const COUNTS = {
  levels: LEVELS.length,
  themes: THEMES.length,
  traps: TRAPS.length,
  treasures: TREASURES.length,
  tools: TOOLS.length,
  modes: MODES.length,
  rivals: RIVALS.length,
  finales: FINALE_LEVELS.length,
  kings: 1,
  seasons: SEASONS.length,
  weathers: WEATHERS.length,
  scouts: 1,
  ghosts: 1,
};
export const COUNT_LINE =
  COUNTS.levels + ' LEVELS · ' + COUNTS.themes + ' GARDENS · ' +
  COUNTS.traps + ' TRAPS · ' + COUNTS.treasures + ' TREASURES · ' +
  COUNTS.tools + ' ACTIVE TOOLS · ' + COUNTS.rivals + ' RIVALS · ' +
  COUNTS.modes + ' MODES · ' + COUNTS.finales + ' FINALES · ' +
  COUNTS.kings + ' HEDGE KING · ' + COUNTS.seasons + ' SEASONS · ' +
  COUNTS.weathers + ' WEATHERS · ' +
  COUNTS.scouts + ' ROBIN SCOUT · ' + COUNTS.ghosts + ' BEST GHOST';
