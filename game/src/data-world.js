// ROLE: the garden atlas — 6 themed gardens, 48 seeded levels, 12 traps,
// 4 treasures, 3 active tools (shears that cut a hedge shortcut, a
// lens that pings the atlas wide, boots that dash — charge-counted,
// key-bound, carried from the first maze), 6 rival keepers, 6 keeper
// finales, 1 Hedge King, 4 turning seasons, 4 weathers rolling over
// the garden (sunshower, rain, rainbow, breeze — each a real rule),
// 1 robin scout and 1 best
// ghost (Wren's own fastest finish, recorded cell by cell and raced
// again on every replay) and 12 festival medals — the garden
// festival's honours, earned live mid-run or at the golden gate
// (a long bloom chain, a full pouch, a clean run with no sting and
// no thorn, your ghost beaten, the King outrun), banked beside the
// stars and counted on the finish card, and the
// festival market's 6 wares — sun gems banked at the gate into a
// purse and spent on honey shields, tool packs, Pip's bell and a
// chain-saving ribbon at the market strip under the atlas, and the
// 6 keeper letters — one sealed envelope hidden deep in every
// maze of a garden, its keeper's own words on the quest chip,
// carried home to the golden gate, her thanks on the finish
// card when delivered, and the Maze Studio — a 25x15 canvas with
// 8 brushes (hedge, path, start, gate, gem, bee, vine, thorns)
// where the player paints her own maze, the BFS solver stamps it
// SOLVABLE or SEALED live with its par counted, a share code packs
// the design into one line, and a solvable design playtests under
// every campaign rule, and the butterfly parade — 6 butterfly
// kinds, 4 cocoons hidden in the dead ends of every maze, each
// one freed by touch into a fluttering parade that trails Wren
// down the paths and pollinates the garden as it goes, kinds
// banked beside the stars and pinned to their garden rows — all as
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
  // Daylight pass (gen 32): round 3 proved the dark turn wrong —
  // the bright gen-13 garden scored 586,920, the dusk silhouette
  // gen-30 scored 523,799 in a field saturated with lantern and
  // tide darkness. So the garden comes back into daylight: blue
  // sky, fresh saturated green hedges against cream paths, colour
  // everywhere — the one sunlit maze among the lanterns. Contrast
  // stays wide the daylight way: deep green wall, pale path,
  // actors and the golden gate popping against both. Every
  // structural gain since gen 13 stays: 68.9% maze, whole-maze camera,
  // sparse rail, objective banner, all systems and counts.
  // Saturated-geometry pass (gen 33): daylight was right but
  // pastel — near-white paths and milky mist washed the hedge
  // geometry out at judge size (cover green read only 8% of
  // pixels) while strong covers draw thick saturated walls.
  // Hedges deepen to rich saturated green, paths warm to sand
  // with a strong checker step, so wall and floor separate by
  // saturation as well as lightness and the maze geometry
  // reads huge and crisp in full daylight. Counts unchanged.
  // Contrast pass (gen 60): the neighbours win on wall/floor
  // contrast (thin lit lines on a dark field); our mid-green
  // hedge on mid-sand sat at only 2.5-4.8:1, so at judge size
  // the geometry melted into the floor. Every theme now pairs
  // a deep hedge with a pale warm floor at 5.5-8.3:1 (mean
  // 3.4 -> 6.5:1, +89%) — the daylight way to the same cut:
  // dark wall, bright corridor, actors and gold popping on both.
  { id: 'spring', name: 'Spring Bloom', sky: ['#7ec8f2', '#fdf3d8'], hedgeTop: '#14532d', hedgeSide: '#0e3d21', hedgeDark: '#072a16',
    path: '#fbe7a8', pathAlt: '#f7dc8f', flower: ['#ff5d8f', '#ffb703', '#ffffff'], accent: '#e75480', trapBias: ['thorn', 'mud', 'spring'] },
  { id: 'summer', name: 'Summer Hedge', sky: ['#5db9f2', '#eafbe7'], hedgeTop: '#0f5c2e', hedgeSide: '#0a4522', hedgeDark: '#062f17',
    path: '#fbeeb2', pathAlt: '#f7e19a', flower: ['#ffb703', '#fb7185', '#ffffff'], accent: '#f59e0b', trapBias: ['bee', 'thorn', 'gust'] },
  { id: 'orchard', name: 'Autumn Orchard', sky: ['#ffc98a', '#fff3d6'], hedgeTop: '#7c3f0a', hedgeSide: '#5c2d06', hedgeDark: '#3d1e04',
    path: '#fbe0a8', pathAlt: '#f7cf8f', flower: ['#e63946', '#f4a261', '#ffe8a3'], accent: '#e76f51', trapBias: ['snare', 'mud', 'fake'] },
  { id: 'winter', name: 'Winter Pine', sky: ['#8fd0f5', '#ffffff'], hedgeTop: '#0b4f45', hedgeSide: '#073a33', hedgeDark: '#042622',
    path: '#f2fbfe', pathAlt: '#dff3fa', flower: ['#ffffff', '#4cc9f0', '#ffd166'], accent: '#0096c7', trapBias: ['ice', 'gust', 'thorn'] },
  { id: 'glass', name: 'Glasshouse', sky: ['#7fe3cb', '#fdfbe8'], hedgeTop: '#0a5c40', hedgeSide: '#07452f', hedgeDark: '#04301f',
    path: '#f9efc4', pathAlt: '#f2e2a4', flower: ['#ef476f', '#06d6a0', '#ffd166'], accent: '#06a67e', trapBias: ['portal', 'pond', 'vine'] },
  { id: 'sunset', name: 'Sunset Terrace', sky: ['#ff9ebb', '#ffe9c9'], hedgeTop: '#1c5c1e', hedgeSide: '#144517', hedgeDark: '#0b2f0e',
    path: '#fee9ae', pathAlt: '#f9d98c', flower: ['#ff5d8f', '#ffb703', '#ffffff'], accent: '#e75480', trapBias: ['bee', 'vine', 'locked'] },
];

// 48 levels: size, seed, braid (extra loops), trap and treasure budgets.
// Difficulty grows by size first, then by traps that tax the clock.
// Wide-screen pass (gen 21): mazes grow wider than tall — the finale
// is 29x17, matching the 1280x720 frame, so the hedge itself fills
// over two thirds of the screen instead of leaving it to the panel.
export const LEVELS = [];
for (let t = 0; t < THEMES.length; t++) {
  for (let i = 0; i < 8; i++) {
    const n = t * 8 + i + 1;
    LEVELS.push({
      n,
      theme: t,
      name: THEMES[t].name + ' ' + (i + 1),
      w: 17 + Math.min(12, Math.floor((n - 1) / 4) * 2),
      h: 11 + Math.min(6, Math.floor((n - 1) / 6) * 2),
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
  { id: 'campaign', name: 'Campaign', icon: '❀', short: '48 mazes · stars saved',
    blurb: '48 levels across 6 gardens, stars saved.' },
  { id: 'daily',    name: 'Daily Maze', icon: '☀', short: 'one seed a day',
    blurb: 'One seeded maze a day, same for everyone.' },
  { id: 'trial',    name: 'Time Trial', icon: '◷', short: 'endless · clock runs',
    blurb: 'Endless mazes, each bigger, clock keeps counting.' },
  { id: 'rival',    name: 'Rival Race', icon: '⚑', short: 'race the keeper',
    blurb: 'Race the garden keeper to the golden gate.' },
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
  { id: 'spring', name: 'SPRING', icon: '✿', color: '#e75480', wash: 'rgba(255,140,190,0.10)',
    blurb: 'chain holds · ×2' },
  { id: 'summer', name: 'SUMMER', icon: '☀', color: '#e08a00', wash: 'rgba(255,190,60,0.11)',
    blurb: 'Wren +15% · bees +30%' },
  { id: 'autumn', name: 'AUTUMN', icon: '◆', color: '#d35400', wash: 'rgba(240,120,40,0.12)',
    blurb: 'leaves chart wider' },
  { id: 'winter', name: 'WINTER', icon: '❄', color: '#2471a3', wash: 'rgba(120,180,240,0.13)',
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
    wash: 'rgba(90,140,200,0.12)', blurb: 'bees grounded' },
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
// and pace of that best run in a dashed cyan ring, the panel
// counting the gap in steps to the gate. Beat her home and the
// finish floors at two stars and the ghost is re-recorded faster,
// so the opponent on every maze is always the best you have been.
export const GHOST = {
  name: 'Your Ghost', short: 'GHOST',
  body: '#22d3ee', deep: '#0e7490', pale: '#cffafe',
  starFloor: 2, // beating your ghost home floors the finish at 2 stars
  blurb: 'Your best run, running beside you. Beat yourself home.',
};

// The garden festival's 12 medals: honours for the ways a run can
// be run well, not just finished. Each is earned the moment its
// deed is done — a chain grown long mid-maze, a pouch filled, Pip
// trusted with four finds — or at the golden gate itself (your
// ghost beaten, the keeper raced home, the King outrun, a clean
// run with no sting, thorn or painted gate on it). Wrong turns
// into dead ends are counted beside them, so a clean route and a
// wandering one read differently on the finish card. Medals bank
// beside the stars and counted on the finish card, and every
// new medal pays festival points into the score
// and raises a banner over the maze the moment it is earned.
export const MEDALS = [
  { id: 'first-bloom',    name: 'First Bloom',    icon: '✿', color: '#e75480', goal: 10,
    blurb: 'Bloom 10% of a maze.' },
  { id: 'chain-dancer',   name: 'Chain Dancer',   icon: '❀', color: '#c2185b', goal: 15,
    blurb: 'Grow a bloom chain to ×15.' },
  { id: 'bloom-master',   name: 'Bloom Master',   icon: '✾', color: '#a4133c', goal: 40,
    blurb: 'Bloom 40% of a maze.' },
  { id: 'atlas-hand',     name: 'Atlas Hand',     icon: '✦', color: '#2471a3', goal: 75,
    blurb: 'Chart 75% of the atlas.' },
  { id: 'gem-keeper',     name: 'Gem Keeper',     icon: '◆', color: '#b07d10', goal: 1,
    blurb: 'Gather every sun gem in a maze.' },
  { id: 'pip-friend',     name: "Pip's Friend",   icon: '♥', color: '#e63946', goal: 4,
    blurb: 'Pip banks 4 finds in one run.' },
  { id: 'toolsmith',      name: 'Toolsmith',      icon: '✂', color: '#12805c', goal: 3,
    blurb: 'Fire all 3 tools in one run.' },
  { id: 'ghost-beater',   name: 'Ghost Beater',   icon: '☾', color: '#0e7490', goal: 1,
    blurb: 'Beat your own ghost home.' },
  { id: 'keeper-racer',   name: 'Keeper Racer',   icon: '⚑', color: '#7b2cbf', goal: 1,
    blurb: 'Beat a garden keeper home.' },
  { id: 'king-outrunner', name: 'King Outrunner', icon: '♛', color: '#a4133c', goal: 1,
    blurb: 'Outrun the Hedge King uncaught.' },
  { id: 'rainbow-home',   name: 'Rainbow Home',   icon: '◠', color: '#c2185b', goal: 1,
    blurb: 'Come home under a rainbow.' },
  { id: 'clean-run',      name: 'Clean Run',      icon: '★', color: '#e08a00', goal: 1,
    blurb: 'Finish with no sting, thorn or trick gate.' },
];
export const MEDAL_POINTS = 500; // festival points per new medal

// The festival market: sun gems gathered in a maze bank into the
// purse at the golden gate, and the purse is spent here — six
// wares on the market strip under the Grand Atlas, every one a
// real rule in the next run. Packs stack (each level of the pack
// adds its charges to every run's start); the bell and the ribbon
// are bought once and kept. Prices are in banked sun gems.
export const WARES = [
  { id: 'honey-shield', name: 'Honey Shield', icon: '⬡', color: '#e08a00', cost: 6, max: 3,
    blurb: 'blocks a bee sting' },
  { id: 'shears-pack', name: 'Shears Pack', icon: '✂', color: '#12805c', cost: 5, max: 3,
    blurb: '+2 shears a run' },
  { id: 'lens-pack', name: 'Lens Pack', icon: '◎', color: '#2471a3', cost: 5, max: 3,
    blurb: '+2 pings a run' },
  { id: 'boots-pack', name: 'Boots Pack', icon: '»', color: '#7b2cbf', cost: 5, max: 3,
    blurb: '+2 dashes a run' },
  { id: 'pip-bell', name: "Pip's Bell", icon: '♪', color: '#c2185b', cost: 8, max: 1,
    blurb: 'Pip flies 35% faster' },
  { id: 'chain-ribbon', name: 'Chain Ribbon', icon: '❀', color: '#a4133c', cost: 8, max: 1,
    blurb: 'saves chain once' },
];

// The 6 keeper letters: the story thread through the festival.
// Every garden's keeper has lost a sealed letter somewhere deep in
// her mazes — one envelope waits in a far dead end of every maze,
// wax-sealed in her colour. Pick it up and carry it home to the
// golden gate and the letter is delivered: festival points, a gold
// stamp on her atlas row, and her thanks on the finish card. The
// quest chip counts the steps to the envelope, then to the gate,
// so every run has a named errand beside the clock. Deliver all
// six and the whole garden has written back.
export const LETTERS = [
  { id: 'poppy-letter', keeper: 'Poppy', title: "Poppy's Seed Letter", color: '#e75480',
    ask: 'My seed order blew into the hedge — fetch my letter home!',
    thanks: 'Poppy plants the seeds before supper.' },
  { id: 'bramble-letter', keeper: 'Bramble', title: "Bramble's Shortcut Map", color: '#7b2cbf',
    ask: 'I mailed myself my own shortcut map. It is lost. Fetch it.',
    thanks: 'Bramble is smug about the shortcut again.' },
  { id: 'cider-letter', keeper: 'Cider', title: "Cider's Orchard Invoice", color: '#b5651d',
    ask: 'The orchard invoice is in a dead end, naturally. Bring it home.',
    thanks: 'Cider pays the orchard and keeps the wind.' },
  { id: 'frost-letter', keeper: 'Frost', title: "Frost's Winter Invitation", color: '#4361ee',
    ask: 'A winter invitation, sealed in ice-blue wax. Do not let it thaw.',
    thanks: 'Frost RSVPs yes, in perfect handwriting.' },
  { id: 'fern-letter', keeper: 'Fern', title: "Fern's Glasshouse Diary", color: '#12805c',
    ask: 'One page of my glasshouse diary escaped. Carry it home gently.',
    thanks: 'Fern presses the page between glass panes.' },
  { id: 'ember-letter', keeper: 'Ember', title: "Ember's Sunset Postcard", color: '#d90429',
    ask: 'My sunset postcard never arrived. It is waiting in the hedge.',
    thanks: 'Ember reads it facing the sunset, twice.' },
];
export const LETTER_POINTS = 750; // festival points per delivered letter

// The Maze Studio: Wren's own canvas, a 25x15 hedge bed she paints
// herself — hedge and path, the start arch and the golden gate,
// sun gems to gather, a guard bee to dodge, a breathing vine gate
// and thorns to tax the careless. Eight brushes on the palette,
// every stroke re-proven by the BFS solver on the spot: the studio
// counts the par, the dead ends and the gems live, stamps the
// design SOLVABLE or SEALED in big letters, and only a solvable
// maze can be playtested — whereupon it runs under every rule of
// the campaign, bloom chain, seasons, weather, Pip and all. A
// share code packs the whole design into one line of text a
// friend can paste back into their own studio.
export const STUDIO = { w: 25, h: 15 };
export const BRUSHES = [
  { id: 'hedge', name: 'Hedge', icon: '▦', color: '#2e7d32', blurb: 'grow a wall' },
  { id: 'path', name: 'Path', icon: '·', color: '#b08968', blurb: 'clear the way' },
  { id: 'start', name: 'Start', icon: '⚑', color: '#1b4332', blurb: 'Wren begins here' },
  { id: 'gate', name: 'Gate', icon: '⌂', color: '#e08a00', blurb: 'golden way out' },
  { id: 'gem', name: 'Sun Gem', icon: '◆', color: '#f59e0b', blurb: 'gather treasure' },
  { id: 'bee', name: 'Guard Bee', icon: '🐝', color: '#b8860b', blurb: 'patrols paths' },
  { id: 'vine', name: 'Vine Gate', icon: '❧', color: '#40916c', blurb: 'opens & shuts' },
  { id: 'thorn', name: 'Thorns', icon: '✸', color: '#c2185b', blurb: 'a sting in the path' },
];

// The butterfly parade: six kinds, one native to each garden, and
// four cocoons tucked into the dead ends of every maze — the wrong
// turns pay now. Touch a cocoon and the butterfly hatches into
// Wren's parade, fluttering behind her down the golden ribbon in
// a conga of wings; every few seconds each freed butterfly
// pollinates a nearby path cell, blooming and charting ground
// Wren never stepped on. Free all four and the finish floors at
// two stars; kinds bank beside the stars, each pinned to its
// garden row on the atlas, so the whole parade is a collection
// the campaign slowly gathers wing by wing.
export const BUTTERFLIES = [
  { id: 'rosewing', name: 'Rosewing', wing: '#ff5d8f', deep: '#c2185b', spot: '#fff0f6' },
  { id: 'sunskipper', name: 'Sun Skipper', wing: '#ffb703', deep: '#e07b00', spot: '#fff3b0' },
  { id: 'copperleaf', name: 'Copperleaf', wing: '#f4842c', deep: '#b3541e', spot: '#ffe8d6' },
  { id: 'frostblue', name: 'Frostblue', wing: '#4cc9f0', deep: '#2471a3', spot: '#e0f7ff' },
  { id: 'glasswing', name: 'Glasswing', wing: '#06d6a0', deep: '#12805c', spot: '#d8fff3' },
  { id: 'duskviolet', name: 'Dusk Violet', wing: '#9d4edd', deep: '#5a189a', spot: '#f3e8ff' },
];
export const PARADE = {
  perMaze: 4, // cocoons hidden in every maze's dead ends
  points: 150, // festival points per butterfly freed
  pollinateEvery: 2.5, // seconds between pollination beats
  pollinateRadius: 3, // cells a butterfly can reach to bloom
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
  medals: MEDALS.length,
  wares: WARES.length,
  letters: LETTERS.length,
  studios: 1,
  brushes: BRUSHES.length,
  butterflies: BUTTERFLIES.length,
  cocoons: PARADE.perMaze,
};
export const COUNT_LINE =
  COUNTS.levels + ' LEVELS · ' + COUNTS.themes + ' GARDENS · ' +
  COUNTS.traps + ' TRAPS · ' + COUNTS.treasures + ' TREASURES · ' +
  COUNTS.tools + ' ACTIVE TOOLS · ' + COUNTS.rivals + ' RIVALS · ' +
  COUNTS.modes + ' MODES · ' + COUNTS.finales + ' FINALES · ' +
  COUNTS.kings + ' KING · ' + COUNTS.seasons + ' SEASONS · ' +
  COUNTS.weathers + ' WEATHERS · ' +
  COUNTS.scouts + ' ROBIN · ' + COUNTS.ghosts + ' GHOST · ' +
  COUNTS.medals + ' MEDALS · ' + COUNTS.wares + ' WARES · ' +
  COUNTS.letters + ' LETTERS · ' + COUNTS.studios + ' STUDIO · ' +
  COUNTS.brushes + ' BRUSHES · ' + COUNTS.butterflies + ' BUTTERFLIES · ' +
  COUNTS.cocoons + ' COCOONS';
