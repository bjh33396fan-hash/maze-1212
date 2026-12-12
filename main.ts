// BLOOMWARD — the maze that blooms where you walk. Wren the gardener
// races the clock through 48 seeded hedge mazes in 6 gardens (Spring
// Bloom, Summer Hedge, Autumn Orchard, Winter Pine, Glasshouse,
// Sunset Terrace), and the garden flowers under her boots: every new
// path cell she steps on blooms, consecutive new ground builds a
// bloom chain that backtracking breaks, and every run is counted in
// bloom percent and best chain beside time, steps and gems — the
// flower carpet spreading across the charted maze while mist still
// hangs over the rest. Every 16 seconds the hedge itself shifts one
// wall — opening a
// flower arch or growing a path shut, forecast in amber 5 seconds
// ahead with a countdown banner, solver-checked so the gate and
// every treasure stay reachable, the atlas redrawing as it moves.
// And the year turns over every maze: 4 seasons rotate every 20
// seconds from the garden's own season, each a real rule — spring
// holds the bloom chain through a backtrack and pays double bloom
// points under drifting petals, summer quickens Wren and the guard
// bees alike, autumn leaves chart the map from further off, winter
// freezes the ponds walkable, slows the bees and puts the shifting
// hedge to sleep under falling snow — the panel season wheel
// counting down to the next turn beside the atlas. And the weather
// rolls over the year: 4 fronts every 18 seconds — a sunshower
// paying double points for treasures, rain grounding the guard
// bees slow and stingless while puddles shine, a rainbow arcing
// clear across the maze to the most useful unfound treasure and
// inking the chart around its foot (home under one floors the
// stars), a breeze streaming pollen sideways and carrying Pip and
// Wren quicker — counted beside the season wheel. And 1 robin
// scout, Pip, flies over the hedges on errands to the most useful
// unfound thing — brass key, bridge switch, star seed, tools, sun
// gems, the golden gate last — charting the atlas in a ring around
// his flight, perching on each find to chirp and fluttering back to
// Wren's shoulder, finds and charted cells counted beside the clock.
// And 3 active tools in her pouch from the first maze, charge-
// counted on glass panel chips beside their key badges: press 1 and
// the hedge shears snip the faced hedge into a shortcut flower arch,
// press 2 and the map lens pings the atlas open in a wide ring,
// press 3 and the swift boots dash at double pace, bee-proof;
// pickups refill the charges and snips, pings and dashes are counted
// on the finish card. And 1 best ghost: every finish is recorded
// cell by cell against the clock, the fastest run on each maze is
// saved and replayed on the next attempt as a translucent cyan
// Wren racing the exact route and pace of your best self, dashed
// cyan trail behind her, the objectives counting the gap in steps
// to the gate and the finish card the verdict in seconds — beat
// your ghost home and she is re-recorded faster: a maze you can
// see, a golden EXIT gate worth
// finding, a map that
// fills as you go — mist lifts off the uncharted cells along the
// golden ribbon of where you walked, the parchment atlas inks in,
// crosses dead ends in red, points a compass at the gate and counts
// the steps left, active-tool charge chips and objective bars
// alongside — and
// every run timed to the
// tenth and counted in steps, gems and score. 12 traps and gates
// (thorns, mud, ice, spring pads,
// flower-ring portals, breathing vine gates, brass gates, painted
// fake exits, guard bees, pond crossings, gusts, root snares),
// 4 treasures (sun gems, brass keys, star seeds, clover hearts),
// 3 active tools (shears cut, lens ping, boots dash), and 6 rival
// keepers
// (Poppy, Bramble, Cider, Frost, Fern, Ember) who race Wren home in
// Rival Race mode — running the true route in a purple ring, dashed
// trail behind them, unlocking gates and bridging ponds as they go,
// head-to-head race bars counting the gap in steps. 6 finales: every
// garden's eighth maze is its keeper's finale, raced head to head
// even in the campaign, and in the last maze 1 Hedge King — the hedge
// itself grown a crown, a leafy giant in a red ring — hunts Wren
// down the true paths by BFS, replanning as the hedge shifts, the
// panel counting the steps he is behind her in red; a catch costs
// 10 seconds and sends him back to his throne stunned. 4 modes
// (campaign, rival race, daily seed, endless time trial), 1–3 star
// finishes against par, saved progress on the Grand Garden Atlas —
// all 48 mazes on one winding parchment path through the 6 gardens,
// finale nodes crowned, charted nodes gold with stars banked of 144,
// Wren on the next maze, each keeper guarding her garden's row. A BFS
// solver robot proves all 48 levels solvable, the keeper's race home,
// and that the King can catch an idler yet be outrun, before they ship.
// This program hands the game in: it copies game/ and screenshots/ to
// the output directory and writes dossier.json with the kit's
// buildDossier, byte for byte the same on every run.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('BLOOMWARD handed in: game/, screenshots/, dossier.json (' + dossier.length + ' bytes)');
