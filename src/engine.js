// Lift rigging calculation engine: single hook, 2, 3 or 4 legs, direct (straight) attachment.
// Units: tonnes (t) for load, metres (m) for geometry, mm for hardware dimensions.
(function (root) {
  const IN = 25.4;

  // Single-leg, straight-pull WLL tables (t). Check every value against the supplier's certificate.
  const SLINGS = {
    chain80: {
      name: 'Chain sling, grade 80 (EN 818-4)', short: 'G80 chain',
      rows: [[6, 1.12], [7, 1.5], [8, 2], [10, 3.15], [13, 5.3], [16, 8], [18, 10], [20, 12.5], [22, 15], [26, 21.2], [32, 31.5]]
        .map(([d, w]) => ({ label: d + ' mm', wll: w }))
    },
    chain100: {
      name: 'Chain sling, grade 100', short: 'G100 chain',
      rows: [[6, 1.4], [7, 1.9], [8, 2.5], [10, 4], [13, 6.7], [16, 10], [18, 12.5], [20, 16], [22, 19], [26, 26.5], [32, 40]]
        .map(([d, w]) => ({ label: d + ' mm', wll: w }))
    },
    // Wire rope: built by wireRows() from construction, grade and termination.
    round: {
      name: 'Round sling, polyester (EN 1492-2)', short: 'Round sling',
      rows: [[1, 'violet'], [2, 'green'], [3, 'yellow'], [4, 'grey'], [5, 'red'], [6, 'brown'], [8, 'blue'], [10, 'orange'], [12, 'orange'], [15, 'orange'], [20, 'orange'], [25, 'orange'], [30, 'orange'], [40, 'orange'], [50, 'orange']]
        .map(([w, c]) => ({ label: w + ' t ' + c, wll: w }))
    },
    web: {
      name: 'Flat webbing sling, polyester (EN 1492-1)', short: 'Webbing',
      rows: [[1, 'violet', 30], [2, 'green', 60], [3, 'yellow', 90], [4, 'grey', 120], [5, 'red', 150], [6, 'brown', 180], [8, 'blue', 240], [10, 'orange', 300]]
        .map(([w, c, b]) => ({ label: w + ' t ' + c + ', ' + b + ' mm', wll: w }))
    }
  };

  // Shackle families. inside = inside length, pin to bow (mm); pin = pin diameter (mm).
  const CROSBY = [
    ['1/4"', 0.5, 1.13, 0.31], ['5/16"', 0.75, 1.22, 0.38], ['3/8"', 1, 1.44, 0.44], ['7/16"', 1.5, 1.69, 0.5],
    ['1/2"', 2, 1.88, 0.64], ['5/8"', 3.25, 2.38, 0.77], ['3/4"', 4.75, 2.81, 0.89], ['7/8"', 6.5, 3.31, 1.02],
    ['1"', 8.5, 3.75, 1.15], ['1-1/8"', 9.5, 4.25, 1.25], ['1-1/4"', 12, 4.69, 1.4], ['1-3/8"', 13.5, 5.25, 1.53],
    ['1-1/2"', 17, 5.75, 1.66], ['1-3/4"', 25, 7, 2.04], ['2"', 35, 7.75, 2.3], ['2-1/2"', 55, 10.5, 2.8],
    ['3"', 85, 13, 3.3], ['3-1/2"', 120, 14.63, 3.76], ['4"', 150, 14.5, 4.26]
  ].map(([size, wll, inside, pin]) => ({ size, wll, inside: Math.round(inside * IN), pin: Math.round(pin * IN) }));
  // Green Pin standard shackles with safety bolt (EN 13889): [WLL t, bow dia a, pin b, inside width e, inside length f] mm.
  const gp = rows => rows.map(([wll, a, pin, width, inside]) => ({ size: wll + ' t (' + a + ' mm bow)', wll, pin, width, inside }));
  const SHACKLE_SETS = {
    crosby: { name: 'Crosby G-2130 bolt-type anchor (bow)', short: 'G-2130 bow', rows: CROSBY },
    gpbow: { name: 'Green Pin G-4163 bow, safety bolt', short: 'Green Pin bow G-4163', rows: gp([
      [0.5, 7, 8, 12, 29], [1, 10, 11, 17, 36.5], [1.5, 11, 13, 19, 43], [2, 13.5, 16, 22, 51], [3.25, 16, 19, 27, 64],
      [4.75, 19, 22, 31, 76], [6.5, 22, 25, 36, 83], [8.5, 25, 28, 43, 95], [9.5, 28, 32, 47, 108], [12, 32, 35, 51, 115],
      [13.5, 35, 38, 57, 133], [17, 38, 42, 60, 146], [25, 45, 50, 74, 178], [35, 50, 57, 83, 197], [42.5, 57, 65, 95, 222],
      [55, 65, 70, 105, 260], [85, 75, 83, 127, 329]]) },
    gpdee: { name: 'Green Pin G-4153 dee, safety bolt', short: 'Green Pin dee G-4153', rows: gp([
      [2, 13.5, 16, 22, 43], [3.25, 16, 19, 27, 51], [4.75, 19, 22, 31, 59], [6.5, 22, 25, 36, 73], [8.5, 25, 28, 43, 85],
      [9.5, 28, 32, 47, 90], [12, 32, 35, 51, 94], [13.5, 35, 38, 57, 115], [17, 38, 42, 60, 127], [25, 45, 50, 74, 149],
      [35, 50, 57, 83, 171], [42.5, 57, 65, 95, 190], [55, 65, 70, 105, 203], [85, 75, 83, 127, 229]]) }
  };
  const SHACKLES = CROSBY;

  // Wire rope slings to EN 13414-1: WLL = MBF x Kt / 5, MBF = K d^2 Rr / 1000 (kN), EN 12385-4 factors.
  const ROPES = {
    '6x19iwrc': { name: '6x19 class IWRC', K: 0.356 },
    '6x36iwrc': { name: '6x36 class IWRC', K: 0.356 },
    '6x19comp': { name: '6x19 class IWRC, compacted strand', K: 0.405 },
    '6x36comp': { name: '6x36 class IWRC, compacted strand', K: 0.405 }
  };
  const TERMS = { ferrule: { name: 'ferrule-secured eyes', kt: 0.9 }, splice: { name: 'hand-spliced eyes', kt: 0.8 } };
  const WIRE_D = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72];
  function wireRows(rope = '6x36iwrc', grade = 1960, term = 'ferrule') {
    const K = ROPES[rope].K, kt = TERMS[term].kt;
    return WIRE_D.map(d => {
      const mbf = K * d * d * grade / 1000;
      return { label: d + ' mm', wll: Math.floor(mbf / 9.80665 * kt / 5 * 100) / 100, mbf: Math.round(mbf) };
    });
  }

  // Hitches. Mode factor multiplies the single-leg straight WLL (EN 13414-1, EN 818-4, EN 1492).
  const CHOKE = { 120: 0.8, 90: 0.7, 60: 0.6, 30: 0.5 }; // choke angle bands; below 120 deg reduced in ASME B30.9 proportions
  // Wire rope bending efficiency against D/d (WRTB / Crosby curve).
  const DD = [[1, 0.5], [2, 0.65], [3, 0.7], [4, 0.75], [5, 0.77], [6, 0.79], [8, 0.83], [10, 0.86], [15, 0.89], [20, 0.91], [25, 0.92], [30, 0.93], [40, 0.95]];
  function bendEff(ratio) {
    if (ratio <= DD[0][0]) return DD[0][1];
    for (let i = 1; i < DD.length; i++) if (ratio <= DD[i][0]) {
      const [a, ea] = DD[i - 1], [b, eb] = DD[i];
      return ea + (eb - ea) * (ratio - a) / (b - a);
    }
    return 0.95;
  }

  const pick = (rows, need) => rows.find(r => r.wll >= need - 1e-9) || null;

  function solve3(M, b) {
    // Gaussian elimination with partial pivoting; returns null if singular.
    const a = M.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < 3; c++) {
      let p = c;
      for (let r = c + 1; r < 3; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      if (Math.abs(a[p][c]) < 1e-9) return null;
      [a[c], a[p]] = [a[p], a[c]];
      for (let r = 0; r < 3; r++) if (r !== c) {
        const f = a[r][c] / a[c][c];
        for (let k = c; k < 4; k++) a[r][k] -= f * a[c][k];
      }
    }
    return a.map((r, i) => r[3] / r[i]);
  }
  const det3 = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

  // Leg tensions for a unit load. u = unit vectors lift point -> hook (3 x n as array of [ux,uy,uz]).
  function tensions(u, len, method) {
    const n = u.length, b = [0, 0, 1];
    const col = idx => [0, 1, 2].map(r => idx.map(j => u[j][r]));
    const out = { T: null, residual: 0, alt: null };
    if (n === 2) {
      // Least squares on the 3x2 system; a residual means the COG is off the line between the points.
      const A = [0, 1, 2].map(r => [u[0][r], u[1][r]]);
      const ata = [[0, 0], [0, 0]], atb = [0, 0];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) { atb[i] += A[r][i] * b[r]; for (let j = 0; j < 2; j++) ata[i][j] += A[r][i] * A[r][j]; }
      const d = ata[0][0] * ata[1][1] - ata[0][1] * ata[1][0];
      if (Math.abs(d) < 1e-12) return null;
      const T = [(atb[0] * ata[1][1] - atb[1] * ata[0][1]) / d, (ata[0][0] * atb[1] - ata[1][0] * atb[0]) / d];
      out.T = T;
      out.residual = Math.hypot(...[0, 1, 2].map(r => A[r][0] * T[0] + A[r][1] * T[1] - b[r]));
      return out;
    }
    if (n === 3) {
      const T = solve3(col([0, 1, 2]), b);
      if (!T) return null;
      out.T = T;
      return out;
    }
    // n === 4: one redundant leg. Null-space vector by cofactors, particular solution from a non-singular triple.
    const subsets = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];
    const nv = [0, 1, 2, 3].map(j => { const idx = [0, 1, 2, 3].filter(k => k !== j); return (j % 2 ? -1 : 1) * det3(col(idx)); });
    let Tp = null;
    for (const s of subsets) { const t = solve3(col(s), b); if (t) { Tp = [0, 0, 0, 0]; s.forEach((j, k) => Tp[j] = t[k]); break; } }
    if (!Tp) return null;
    const nn = nv.reduce((a, v, j) => a + len[j] * v * v, 0);
    // Matched slings, rigid load: minimise complementary energy sum(T^2 L / EA) with equal EA.
    const alpha = nn > 1e-12 ? -nv.reduce((a, v, j) => a + len[j] * Tp[j] * v, 0) / nn : 0;
    out.T = Tp.map((t, j) => t + alpha * nv[j]);
    // Worst case with any one leg slack: largest tension each leg sees over the valid 3-leg subsets.
    const worst = [0, 0, 0, 0]; let valid = 0;
    for (const s of subsets) {
      const t = solve3(col(s), b);
      if (!t || t.some(x => x < -1e-9)) continue;
      valid++; s.forEach((j, k) => worst[j] = Math.max(worst[j], t[k]));
    }
    out.alt = valid ? worst : null;
    return out;
  }

  function calculate(inp) {
    const warn = [], errors = [];
    const n = inp.legs;
    const pts = inp.pts.slice(0, n);
    const c = inp.cog;
    const Wd = inp.weight * inp.contingency * inp.daf;
    const zAvail = inp.hookHeight - inp.clearance; // hook saddle height above the load's underside when lifted
    const topZ = Math.max(...pts.map(p => p.z));
    const plan = pts.map(p => Math.hypot(p.x - c.x, p.y - c.y));
    const reqZ = deg => Math.max(...pts.map((p, i) => p.z + plan[i] / Math.tan(deg * Math.PI / 180)));
    const hookFor = deg => reqZ(deg) + inp.topAllow + inp.clearance;
    const res = { n, Wd, warn, errors, hookFor45: hookFor(45), hookFor60: hookFor(60), hookFor30: hookFor(30) };

    if (!(inp.weight > 0)) errors.push('Enter the load weight.');
    if (zAvail - inp.topAllow <= topZ + 0.05) errors.push('No headroom: the hook cannot get above the lift points at this hook height and lift-off clearance.');
    if (errors.length) return res;

    // Hook saddle position: always vertically above the COG for a level lift.
    let zh = zAvail - inp.topAllow; // top of slings (bearing point of the sling eyes)
    if (inp.mode === 'target') {
      const need = reqZ(inp.targetAngle);
      if (need < zh) zh = need; else warn.push(`Not enough headroom for ${inp.targetAngle}° legs; using all the available hook height.`);
      if (zh < topZ + 0.3) zh = Math.min(zAvail - inp.topAllow, topZ + 0.3);
    }
    const hook = { x: c.x, y: c.y, z: zh };
    const legs = pts.map((p, i) => {
      const v = [hook.x - p.x, hook.y - p.y, hook.z - p.z];
      const L = Math.hypot(...v);
      return { i, p, L, u: v.map(x => x / L), plan: plan[i], angle: Math.acos(v[2] / L) * 180 / Math.PI };
    });
    res.hook = hook; res.legs = legs;
    res.hookUsed = zh + inp.topAllow + inp.clearance;

    const sol = tensions(legs.map(l => l.u), legs.map(l => l.L), inp.method4);
    if (!sol) { errors.push('The lift points are in line with each other (or the hook), so the slings cannot share the load. Move a lift point.'); return res; }

    let factor = 1, T = sol.T, methodNote = '';
    if (n === 4) {
      if (inp.method4 === 'worst3' && sol.alt) { T = sol.alt; methodNote = 'Worst case of any 3 legs carrying the load (one leg slack).'; }
      else { factor = inp.skl; methodNote = `Matched slings sharing the load on a rigid object, times a skew load factor of ${inp.skl}.`; }
    } else if (n === 3) methodNote = 'Statically determinate: exact share for 3 legs.';
    else methodNote = 'Statically determinate: exact share for 2 legs (the formulas on the reference sheet).';
    res.methodNote = methodNote;

    if (n === 2) {
      const [a, b2] = pts, dx = b2.x - a.x, dy = b2.y - a.y, span = Math.hypot(dx, dy);
      const off = Math.abs((c.x - a.x) * dy - (c.y - a.y) * dx) / span;
      res.cogOffLine = off;
      if (off > Math.max(0.01, span * 0.005)) errors.push(`The COG is ${(off * 1000).toFixed(0)} mm off the line between the 2 lift points (in plan). A 2-leg lift will roll until the COG is under that line. Move the lift points or use 3 or 4 legs.`);
      const t = ((c.x - a.x) * dx + (c.y - a.y) * dy) / (span * span);
      const zLine = a.z + t * (b2.z - a.z);
      if (t < 0 || t > 1) errors.push('The COG is outside the two lift points: one sling would go slack.');
      if (c.z > zLine) warn.push('The lift points are below the COG. With only 2 legs the load can roll over about the line between them. Use lift points above the COG or add legs.');
    }
    if (T.some(x => x < -1e-6)) errors.push('At least one leg goes slack: the COG is outside the pattern of lift points (in plan). Move the lift points so they surround the COG.');

    legs.forEach((l, i) => {
      l.Tunit = T[i];
      l.T = Math.max(0, T[i]) * Wd * factor;
      l.V = l.T * l.u[2];
      l.H = l.T * Math.hypot(l.u[0], l.u[1]);
      if (l.angle > 60) errors.push(`Leg ${i + 1} is ${l.angle.toFixed(1)}° from vertical. Do not exceed 60° (120° between legs). Raise the hook or bring the lift points closer to the COG.`);
      else if (l.angle > 45) warn.push(`Leg ${i + 1} is ${l.angle.toFixed(1)}° from vertical (45–60° band). Multi-leg set ratings drop in this band; check the set's WLL.`);
    });
    if (n === 4 && sol.alt) res.worst3 = sol.alt.map(t => t * Wd);
    if (n === 4) res.share = sol.T.map(t => t * Wd);

    const maxT = Math.max(...legs.map(l => l.T));
    res.maxT = maxT;

    // Sling table for this type.
    let table = SLINGS[inp.slingType];
    if (inp.slingType === 'wire') {
      const rope = ROPES[inp.rope] ? inp.rope : '6x36iwrc', grade = inp.grade || 1960, term = TERMS[inp.term] ? inp.term : 'ferrule';
      table = { name: `Wire rope sling, ${ROPES[rope].name} ${grade} N/mm², ${TERMS[term].name} (EN 13414-1)`, short: 'Wire rope ' + ROPES[rope].name, rows: wireRows(rope, grade, term) };
    }
    const isWire = inp.slingType === 'wire', soft = inp.slingType === 'round' || inp.slingType === 'web';
    const hitch = inp.hitch || 'direct';
    const bendD = inp.bendDia || 0; // mm, what a basket wraps around
    // Mode factor for a given row (wire basket depends on the rope diameter through D/d).
    const mode = row => {
      if (hitch === 'choke') return CHOKE[inp.chokeAngle] || 0.8;
      if (hitch === 'basket') {
        if (isWire) { const d = parseFloat(row.label); return 2 * (bendD > 0 ? bendEff(bendD / d) : 0.5); }
        return 2;
      }
      return 1;
    };
    table.rows = table.rows.map(r => ({ ...r, mode: mode(r), rating: r.wll * mode(r) }));
    res.sling = table.rows.find(r => r.rating >= maxT - 1e-9) || null;
    res.slingName = table.name; res.slingShort = table.short; res.hitch = hitch;
    if (res.sling) res.sling.parts = hitch === 'basket' ? 2 : 1;
    if (!res.sling) errors.push(`No ${table.short} in the table is rated for ${maxT.toFixed(2)} t per leg in a ${hitch} hitch. Use a heavier sling type, another hitch or more legs.`);

    const shackles = (SHACKLE_SETS[inp.shackleType] || SHACKLE_SETS.crosby);
    res.shackleName = shackles.name; res.shackleShort = shackles.short;
    const needShackle = hitch === 'direct' || (hitch === 'choke' && inp.chokeShackle);
    res.shackle = needShackle ? pick(shackles.rows, maxT) : null;
    res.shackleRole = hitch === 'direct' ? 'at lift points' : 'in the choke';
    if (needShackle && !res.shackle) errors.push(`No ${shackles.short} shackle in the table is rated for ${maxT.toFixed(2)} t.`);
    res.topShackle = pick(shackles.rows, Wd);

    // Hitch notes.
    if (hitch === 'choke') {
      res.hitchNote = `Choke hitch: sling WLL × ${mode({})} (choke angle ${inp.chokeAngle >= 120 ? '120° or more' : 'band from ' + inp.chokeAngle + '°'}). Lift point coordinates are the choke points.`;
      warn.push('Choke hitch: the choke grips by friction only. Check the load cannot slide along the sling; tag lines alone do not stop it.');
    } else if (hitch === 'basket') {
      res.hitchNote = isWire
        ? `Basket hitch: both eyes on the hook, two parallel parts per leg. Sling WLL × 2 × bend efficiency at D/d (${bendD > 0 ? bendD + ' mm bend' : 'no bend diameter given, 50% used'}).`
        : 'Basket hitch: both eyes on the hook, two parallel parts per leg, sling WLL × 2.';
      warn.push('Basket hitch: the load must be prevented from sliding or tipping in the slings. Each basket needs its own leg position; check the parts stay near parallel.');
      if (isWire && res.sling) {
        const dd = bendD / parseFloat(res.sling.label);
        if (!(bendD > 0)) warn.push('Enter the diameter the wire rope bends around to use the D/d bend efficiency. Without it 50% is assumed.');
        else if (dd < 6) warn.push(`D/d is only ${dd.toFixed(1)} for the selected rope. Below 6 the rope can be damaged permanently; use a larger bend (padding, saddle) or a soft sling.`);
        res.dd = dd;
      }
    }
    if (soft && hitch !== 'direct') warn.push('Soft slings: protect them from sharp edges and corners (sleeves or edge protectors).');

    const inside = hitch === 'direct' && res.shackle ? res.shackle.inside / 1000 : 0;
    const wrap = inp.wrap > 0 ? inp.wrap : 0;
    legs.forEach(l => {
      l.ewl = hitch === 'basket' ? 2 * l.L + wrap : hitch === 'choke' ? l.L + wrap : l.L - inside;
      const inc = inp.lengthInc > 0 ? inp.lengthInc : 0;
      l.ewlOrder = inc ? Math.round(l.ewl / inc) * inc : l.ewl;
      l.slingUtil = res.sling ? l.T / res.sling.rating : null;
      l.shackleUtil = res.shackle ? l.T / res.shackle.wll : null;
    });
    if (hitch !== 'direct' && !(wrap > 0)) warn.push(hitch === 'choke' ? 'Enter the girth at the choke point so the sling length includes the wrap.' : 'Enter the length of sling in contact with the load so the sling length includes it.');
    const lens = legs.map(l => l.ewl);
    res.unequal = Math.max(...lens) - Math.min(...lens) > 0.01;
    return res;
  }

  const api = { SLINGS, SHACKLES, SHACKLE_SETS, ROPES, TERMS, wireRows, bendEff, calculate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rig = api;
})(this);
