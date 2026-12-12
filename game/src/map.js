// The branching room map: 15 rows per act, 2-4 rooms a row, every road ending
// at the boss bell on row 14. Pure generation from the run's seeded RNG — the
// same seed always floods the same tower.
export const MAP_ROWS = 15;
export const MAP_COLS = 5; // columns 0..4, boss sits centre (2)

const rand = (r) => (typeof r === 'function' ? r() : r && r.next ? r.next() : Math.random());

function pickType(r, row) {
  if (row === 0) return 'combat';
  if (row === MAP_ROWS - 1) return 'boss';
  if (row === MAP_ROWS - 2) return 'rest'; // forge before the bell
  const roll = rand(r);
  // Elites only once the deck has had a chance to grow.
  if (row >= 3 && roll < 0.13) return 'elite';
  if (roll < 0.52) return 'combat';
  if (roll < 0.64) return 'rest';
  if (roll < 0.73) return 'shop';
  return 'event';
}

export function generateMap(r, act = 1) {
  const nodes = [];
  const rows = [];
  let id = 0;
  for (let row = 0; row < MAP_ROWS; row++) {
    const count = row === MAP_ROWS - 1 ? 1 : 2 + Math.floor(rand(r) * 3); // 2..4
    const cols = row === MAP_ROWS - 1 ? [2] : sampleCols(r, count);
    const rowNodes = cols.map((col) => {
      const node = {
        id: id++, row, col, act,
        type: pickType(r, row),
        next: [], visited: false, done: false,
      };
      nodes.push(node);
      return node;
    });
    rows.push(rowNodes);
  }
  // Edges: each room leads to its 1-2 nearest rooms on the next row, then any
  // orphaned room above adopts its nearest room below, so no road dead-ends
  // and every room is reachable from somewhere.
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    const below = rows[row], above = rows[row + 1];
    for (const node of below) {
      const sorted = [...above].sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && rand(r) < 0.45 && Math.abs(sorted[1].col - node.col) <= 2) {
        node.next.push(sorted[1].id);
      }
    }
    for (const up of above) {
      if (!below.some((n) => n.next.includes(up.id))) {
        const nearest = [...below].sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
    for (const node of below) node.next = [...new Set(node.next)].sort((a, b) => a - b);
  }
  return { nodes, currentId: null, act };
}

function sampleCols(r, count) {
  const cols = [0, 1, 2, 3, 4];
  for (let i = cols.length - 1; i > 0; i--) {
    const j = Math.floor(rand(r) * (i + 1));
    [cols[i], cols[j]] = [cols[j], cols[i]];
  }
  return cols.slice(0, count).sort((a, b) => a - b);
}

export function nodeById(map, id) {
  return map && map.nodes ? map.nodes.find((n) => n.id === id) || null : null;
}

// Rooms the player may enter right now: row 0 before the first step, else the
// current room's outgoing edges that are not already cleared.
export function availableNodes(state) {
  const map = state.map;
  if (!map) return [];
  if (map.currentId == null) return map.nodes.filter((n) => n.row === 0);
  const cur = nodeById(map, map.currentId);
  if (!cur) return map.nodes.filter((n) => n.row === 0);
  return cur.next.map((id) => nodeById(map, id)).filter((n) => n && !n.done);
}
