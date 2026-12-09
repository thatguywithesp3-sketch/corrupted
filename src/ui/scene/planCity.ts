// The city of Era I as an artist's bird's-eye map of the 1870s: every house of the plan (engine/cityplan.ts) is
// raised into a little building — plastered walls pricked with windows, a hipped or gabled roof of tile or slate,
// a chimney, a shadow thrown on the street — and the gardens are full of round shaded trees.
//
// Projection: "plan oblique", as on the period's pictorial plans: the ground stays a true plan, heights rise
// straight up the sheet (screen y − z). Light comes from the west and a little from the south, high; shadows fall
// east. Painter's order: everything is cut into horizontal bands by depth and drawn band by band, back to front,
// so a house in front covers the roofs behind it. Inside a band the houses stand side by side, so each band can be
// a handful of merged paths (one per material and per shade), a few thousand elements for the whole city.
import * as G from '../../engine';

type P3 = [number, number, number];
// a tenth of a unit is half a pixel at the usual zoom: enough, and it keeps the city's paths light for a phone
const f = (n: number) => { const s = n.toFixed(1); return s.endsWith('.0') ? s.slice(0, -2) : s; };
const S = (p: P3) => `${f(p[0])} ${f(p[1] - p[2])}`;
const poly = (ps: P3[]) => `M${ps.map(S).join('L')}Z`;

/** light: the afternoon sun from the south-west and high, as the panorama painters liked it: the fronts the
 *  viewer sees are in the light, the east sides in shade, shadows fall north-east behind the houses */
const L = (() => { const v = [-0.5, 0.62, 0.6]; const n = Math.hypot(...v); return v.map((x) => x / n); })();
const lum = (n: number[]) => { const k = Math.hypot(...n) || 1; return Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / k); };
const cross = (a: P3, b: P3, c: P3) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

function inside(p: G.Pt, pl: G.Pt[]) {
  let c = false;
  for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) {
    const [xi, yi] = pl[i], [xj, yj] = pl[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const districtOf = (x: number, y: number): string => (Object.keys(G.DISTRICTS) as G.District[]).find((k) => inside([x, y], G.DISTRICTS[k].poly)) || 'old';

/** one storey, and the plinth under the ground floor */
const STOREY = 0.5, PLINTH = 0.12;

/** materials. Walls: six plasters (cream, ochre, pale rose, stone grey, straw, salmon), brick, weathered timber.
 *  Roofs: red tile, brown tile, slate, copper, dark mansard slate, old mossy tile */
const WALLS = ['#EADFC6', '#E2C597', '#EBD3C3', '#DAD6CB', '#EFDDA8', '#E4B9A0', '#B47A58', '#BBA383'];
const ROOFS = ['#B66A4C', '#9A5C46', '#7B8084', '#6E9886', '#6B747B', '#9A7E5E'];

/** which city the sheet shows. 'e1' — the 1870s; 'e2' — forty years on, in 1914: the market and the station
 *  grown into four- and five-storey blocks, more slate and zinc, the works with their stacks; 'e2civil' — the
 *  same city in 1920–21, with burnt-out shells round the barricades and cold stacks; 'e2soviet' — from 1922,
 *  the shells cleared, the stacks smoking again, red flags over the offices, the crosses gone from the spires */
export type CityAge = 'e1' | 'e2' | 'e2civil' | 'e2soviet';
/** the colours of each print: Era I hand-tinted, 1914 sooted by forty years of coal, the 1922 municipal print flat */
export const PALETTE: Record<CityAge, { walls: string[]; roofs: string[] }> = {
  e1: { walls: WALLS, roofs: ROOFS },
  e2: { walls: ['#E2D8C2', '#D9C098', '#E0CDBF', '#D2CFC6', '#E3D4A8', '#D9B49E', '#A8705A', '#A8977E'], roofs: ['#A8664C', '#8E5A48', '#737A80', '#6A8C80', '#646C73', '#8E7A60'] },
  e2civil: { walls: ['#D9CFBA', '#CFB892', '#D6C4B6', '#C9C6BE', '#DACBA2', '#CFAC98', '#9C6A56', '#9C8C76'], roofs: ['#9C624C', '#845646', '#6C7278', '#64847A', '#5E666C', '#84725C'] },
  e2soviet: { walls: ['#EAE3D0', '#E2D2AE', '#E7D5C8', '#DCDAD2', '#E9DDB6', '#DFC3AE', '#B8806A', '#B5A487'], roofs: ['#B4705A', '#9C6E60', '#8A9096', '#7E9A90', '#7A8288', '#9C8870'] }
};
/** where the civil war burnt (the same places the war layer marks): the bridge, the harbour gate, the station */
export const BURNT: [number, number, number][] = [[40, 180, 7], [232, 238, 6], [176, 290, 5], [62, 322, 5]];
const BRICK = 6, TIMBER = 7, SLATE = 2, COPPER = 3, MANSARD = 4;

export interface Band {
  walls: string[]; front: string[]; roofs: string[]; dark: string; deep: string; light: string;
  /** strokes: window rows, shop fronts, dormers, eave and plinth shadows, roof courses, outlines */
  win: string; shop: string; awnR: string; awnG: string; smoke: string; dorm: string; eave: string; course: string; line: string; aged: string; fresh: string;
  crown: string; crownLit: string; crownHi: string;
  /** burnt-out interiors, black smoke, red flags */
  char: string; soot: string; flag: string;
}
const newBand = (): Band => ({ walls: WALLS.map(() => ''), front: WALLS.map(() => ''), roofs: ROOFS.map(() => ''), dark: '', deep: '', light: '', win: '', shop: '', awnR: '', awnG: '', smoke: '', dorm: '', eave: '', course: '', line: '', aged: '', fresh: '', crown: '', crownLit: '', crownHi: '', char: '', soot: '', flag: '' });

/** the kinds of house the city is made of; each quarter has its own mix */
type Kind = 'merchant' | 'stepped' | 'mansard' | 'town' | 'cottage' | 'villa' | 'warehouse';

/** a face goes to the shade layers by how much light it catches */
function shadeFace(b: Band, d: string, n: number[]) {
  const l = lum(n);
  if (l < 0.3) b.deep += d; else if (l < 0.58) b.dark += d; else if (l > 0.86) b.light += d;
}

const BAND = 1.6;

/** the convex hull of a few ground points (monotone chain): a footprint and its shadow swept by the sun */
function hull2(ps: P3[]): P3[] {
  const s = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const x = (o: P3, a: P3, b: P3) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P3[] = [], up: P3[] = [];
  for (const p of s) { while (lo.length > 1 && x(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of s.reverse()) { while (up.length > 1 && x(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/** points along an avenue's path (M, L, C commands only, absolute), every `step` units or so */
function sampleRoad(d: string, step: number): G.Pt[] {
  const tok = d.match(/[MLC]|-?[\d.]+/g) || [];
  const out: G.Pt[] = [];
  let i = 0, cur: G.Pt = [0, 0], cmd = 'M';
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[MLC]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') { cur = [num(), num()]; out.push(cur); cmd = 'L'; continue; }
    if (cmd === 'L') {
      const nx = num(), ny = num(), n = Math.max(1, Math.ceil(Math.hypot(nx - cur[0], ny - cur[1]) / step));
      for (let k = 1; k <= n; k++) out.push([cur[0] + ((nx - cur[0]) * k) / n, cur[1] + ((ny - cur[1]) * k) / n]);
      cur = [nx, ny];
    } else {
      const c1: G.Pt = [num(), num()], c2: G.Pt = [num(), num()], e: G.Pt = [num(), num()];
      const n = Math.max(2, Math.ceil(Math.hypot(e[0] - cur[0], e[1] - cur[1]) / step));
      for (let k = 1; k <= n; k++) {
        const t = k / n, u = 1 - t;
        out.push([u * u * u * cur[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * e[0], u * u * u * cur[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * e[1]]);
      }
      cur = e;
    }
  }
  return out;
}

function buildCity(age: CityAge) {
  const plan = G.getPlan(), e2 = age !== 'e1';
  const bands = new Map<number, Band>();
  const band = (y: number) => { const k = Math.floor(y / BAND); let b = bands.get(k); if (!b) { b = newBand(); bands.set(k, b); } return b; };
  let shadows = '';

  /** one building. Footprint `hw × hh` turned by `deg`; walls `H` high; the roof `R` high, its ridge along the
   *  longer side unless `ridgeV` turns it across (a gable to the street); `gable`: the ends are wall, not roof;
   *  `stepped`: those gable ends rise in steps above the roof; `mansard`: a steep slate skirt with dormers under a
   *  low top; `spire`: a pyramid. Windows run in rows, one per storey, along every wall the viewer sees. */
  const building = (o: { x: number; y: number; deg: number; hw: number; hh: number; H: number; R: number; gable: boolean; wi: number; ri: number; chimney: boolean; tone: number;
    storeys: number; ridgeV?: boolean; stepped?: boolean; mansard?: boolean; shop?: boolean; spire?: boolean; jit?: number; ruin?: boolean; flag?: boolean; cross?: boolean; stack?: boolean }) => {
    const a = (o.deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), { hw, hh, H, R } = o;
    const J = o.jit ?? 0.05;
    // a hand never draws two corners quite square: each corner of the footprint is nudged a little
    const Q = (u: number, v: number, z = 0): P3 => [o.x + u * ca - v * sa, o.y + u * sa + v * ca, z];
    const Qj = (u: number, v: number, k: number): P3 => { const p = Q(u, v); return [p[0] + (hash(o.x + k, o.y) - 0.5) * J, p[1] + (hash(o.y, o.x + k) - 0.5) * J, 0]; };
    const base = [Qj(-hw, -hh, 1), Qj(hw, -hh, 2), Qj(hw, hh, 3), Qj(-hw, hh, 4)];
    const top = base.map((p) => [p[0], p[1], H] as P3);
    const b = band(Math.max(...base.map((p) => p[1])));

    // the shadow on the street: the footprint swept east by the light
    const sh = H + R * 0.6, sx = sh * 0.62, sy = -sh * 0.55;
    shadows += poly(hull2([...base, ...base.map((p) => [p[0] + sx, p[1] + sy, 0] as P3)]));

    // walls the viewer sees (south-ish): plaster, shade, and their life — window rows, a shop front, the shadow
    // of the eaves along the top and a darker plinth along the street
    const L3 = (p: P3, q: P3, t0: number, t1: number, z: number) => `M${S([p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0, z])}L${S([p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1, z])}`;
    for (let e = 0; e < 4; e++) {
      const p = base[e], q = base[(e + 1) % 4], nx = q[1] - p[1], ny = -(q[0] - p[0]);
      if (ny <= 0.02) continue;
      const d = poly([p, q, top[(e + 1) % 4], top[e]]);
      b.walls[o.wi] += d; shadeFace(b, d, [nx, ny, 0]);
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.45 || o.spire) { b.eave += L3(p, q, 0, 1, H - 0.06); continue; }
      const m = Math.min(0.42, 0.16 / len * 2) / 2 + 0.06 / len;
      for (let s = 0; s < o.storeys; s++) {
        const z = PLINTH + s * STOREY + STOREY * 0.5;
        if (z > H - 0.12) break;
        if (s === 0 && o.shop) {
          b.shop += L3(p, q, m, 1 - m, PLINTH + 0.17);
          // a striped awning over the shop window on some of them, red or green
          if (o.tone > 0.45) { const aw = L3(p, q, m * 0.8, 1 - m * 0.8, PLINTH + 0.4); if (o.tone > 0.72) b.awnG += aw; else b.awnR += aw; }
          continue;
        }
        b.win += L3(p, q, m, 1 - m, z);
      }
      b.eave += L3(p, q, 0, 1, H - 0.06) + L3(p, q, 0, 1, 0.04);
    }

    if (o.ruin) {
      // a burnt-out shell: the walls stand, the roof is gone, the inside is black; some still smoulder
      b.char += poly(top);
      b.line += poly(top);
      if (o.tone > 0.55) { const c = top[2]; b.soot += `M${f(c[0])} ${f(c[1] - H)}c.5 -.8 -.3 -1.5 .5 -2.3s.9 -1.1 1.8 -1.6`; }
      return;
    }
    if (o.stack) {
      // a factory stack: a tall brick shaft with a dark cap, smoking unless the works stand cold
      const c = top[2];
      b.deep += `M${f(c[0] - 0.12)} ${f(c[1] - H - 0.25)}h.5v.25h-.5Z`;
      if (age !== 'e2civil') b.soot += `M${f(c[0] + 0.1)} ${f(c[1] - H - 0.3)}c.6 -.7 0 -1.4 1 -2s1.2 -.8 2.4 -1.2`;
      return;
    }
    // the roof
    const [c0, c1, c2, c3] = top;
    let rt = top, rH = H, rR = R, rhw = hw, rhh = hh;
    if (o.mansard) {
      // the steep skirt: from the eaves to a ring pulled in and raised; dormers along its middle
      const m = 0.24, zM = H + 0.5;
      const ring = [Q(-hw + m, -hh + m, zM), Q(hw - m, -hh + m, zM), Q(hw - m, hh - m, zM), Q(-hw + m, hh - m, zM)];
      const mid: P3 = [o.x, o.y, H];
      const skirt = [0, 1, 2, 3].map((i) => [top[i], top[(i + 1) % 4], ring[(i + 1) % 4], ring[i]]);
      skirt.sort((A, B) => Math.min(...A.map((p) => p[1])) - Math.min(...B.map((p) => p[1])));
      skirt.forEach((fc) => {
        const n = cross(fc[0], fc[1], fc[2]), cx = (fc[0][0] + fc[2][0]) / 2, cy = (fc[0][1] + fc[2][1]) / 2;
        const up = n[0] * (cx - mid[0]) + n[1] * (cy - mid[1]) < 0 ? n.map((x) => -x) : n;
        if (up[1] + up[2] <= 1e-6) return;
        const d = poly(fc);
        b.roofs[MANSARD] += d; shadeFace(b, d, up);
        const lo = fc[0], hi = fc[1], l2 = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
        if (l2 > 0.6) { const zz = H + 0.24; b.dorm += L3([lo[0], lo[1], 0], [hi[0], hi[1], 0], 0.18, 0.82, zz); }
      });
      rt = ring; rH = zM; rR = Math.min(R * 0.35, 0.35); rhw = hw - m; rhh = hh - m;
    }
    const long = o.ridgeV ? false : rhw >= rhh, Lh = long ? rhw : rhh, Sh = long ? rhh : rhw;
    const rr = o.spire ? 0.001 : o.gable ? Lh : Math.max(0.05, Lh - Sh * 0.9);
    const RQ = (u: number, v: number): P3 => [o.x + u * ca - v * sa, o.y + u * sa + v * ca, rH + rR];
    const R1 = long ? RQ(-rr, 0) : RQ(0, -rr), R2 = long ? RQ(rr, 0) : RQ(0, rr);
    const [t0, t1, t2, t3] = rt;
    const faces: P3[][] = long
      ? [[t0, t1, R2, R1], [t3, R1, R2, t2], [t0, R1, t3], [t1, t2, R2]]
      : [[t1, t2, R2, R1], [t0, R1, R2, t3], [t0, t1, R1], [t3, R2, t2]];
    faces.sort((A, B) => Math.min(...A.map((p) => p[1])) - Math.min(...B.map((p) => p[1])));
    const mid: P3 = [o.x, o.y, rH + rR * 0.3];
    const ri = o.mansard ? MANSARD : o.ri;
    faces.forEach((fc) => {
      // the outward normal (away from the building's heart); a face turned from the viewer is not drawn at all —
      // in this projection the eye looks along (0, -1, -1), so a face shows when ny + nz > 0
      const n = cross(fc[0], fc[1], fc[2]), cx = fc.reduce((s, p) => s + p[0], 0) / fc.length, cy = fc.reduce((s, p) => s + p[1], 0) / fc.length, cz = fc.reduce((s, p) => s + p[2], 0) / fc.length;
      const up = n[0] * (cx - mid[0]) + n[1] * (cy - mid[1]) + n[2] * (cz - mid[2]) < 0 ? n.map((x) => -x) : n;
      if (up[1] + up[2] <= 1e-6) return;
      if (o.gable && fc.length === 3) {
        // a gable end is wall: drawn after the roofs, so a stepped gable can stand up above them
        const [g0, apex, g1] = fc[0][2] === rH + rR ? [fc[1], fc[0], fc[2]] : fc[1][2] === rH + rR ? [fc[0], fc[1], fc[2]] : [fc[0], fc[2], fc[1]];
        let d: string;
        if (o.stepped) {
          const pt = (t: number, z: number): P3 => [g0[0] + (g1[0] - g0[0]) * t, g0[1] + (g1[1] - g0[1]) * t, z];
          const st = 3, out: P3[] = [pt(0, rH)];
          for (let k = 0; k < st; k++) { const tt = (k / st) * 0.5, z = rH + rR * ((k + 1) / st) + 0.12; out.push(pt(tt, z), pt(tt + 0.5 / st, z)); }
          for (let k = st - 1; k >= 0; k--) { const tt = 1 - (k / st) * 0.5, z = rH + rR * ((k + 1) / st) + 0.12; out.push(pt(tt - 0.5 / st, z), pt(tt, z)); }
          out.push(pt(1, rH));
          d = poly(out);
        } else d = poly([g0, apex, g1]);
        b.front[o.wi] += d; shadeFace(b, d, [up[0], up[1], 0]);
        b.line += d;
        // an attic window in the gable
        if (!o.spire && rR > 0.5) b.dorm += L3([g0[0], g0[1], 0], [g1[0], g1[1], 0], 0.42, 0.58, rH + rR * 0.35);
        return;
      }
      const d = poly(fc);
      b.roofs[ri] += d; shadeFace(b, d, up);
      // no two roofs alike: some tiles weathered dark, some new and bright
      if (o.tone < 0.22) b.aged += d; else if (o.tone > 0.82) b.fresh += d;
      // courses of tile or slate, parallel to the eaves
      if (!o.spire) {
        const lo = fc.filter((p) => p[2] === rH), hi = fc.filter((p) => p[2] > rH);
        if (lo.length === 2) {
          const h0 = hi[0], h1 = hi[hi.length - 1];
          const near = Math.hypot(lo[0][0] - h0[0], lo[0][1] - h0[1]) <= Math.hypot(lo[0][0] - h1[0], lo[0][1] - h1[1]);
          const A = lo[0], B = lo[1], C = near ? h1 : h0, D = near ? h0 : h1;
          const wide = Math.hypot(B[0] - A[0], B[1] - A[1]) > 1.4;
          for (const k of wide ? [0.34, 0.67] : [0.5]) {
            const P = [A[0] + (D[0] - A[0]) * k, A[1] + (D[1] - A[1]) * k, A[2] + (D[2] - A[2]) * k] as P3;
            const Qp = [B[0] + (C[0] - B[0]) * k, B[1] + (C[1] - B[1]) * k, B[2] + (C[2] - B[2]) * k] as P3;
            b.course += `M${S(P)}L${S(Qp)}`;
          }
        }
      }
    });
    b.line += `M${S(c0)}L${S(c1)}L${S(c2)}L${S(c3)}ZM${S(R1)}L${S(R2)}`;
    if (o.chimney) {
      const t = 0.25 + o.tone * 0.5, cx = R1[0] + (R2[0] - R1[0]) * t, cy = R1[1] + (R2[1] - R1[1]) * t, z = rH + rR * 0.85;
      b.deep += `M${f(cx - 0.11)} ${f(cy - z)}h.22v-.4h-.22Z`;
      b.line += `M${f(cx - 0.14)} ${f(cy - z - 0.4)}h.28`;
      // a thread of smoke from a few of them, drifting east with the wind
      if (o.tone > 0.9) b.smoke += `M${f(cx)} ${f(cy - z - 0.5)}c.3 -.5 -.2 -.9 .3 -1.4s.5 -.7 1.1 -1`;
    }
    if (o.flag) { const m = RQ(0, 0); b.line += `M${S(m)}l0 -1.1`; b.flag += `M${f(m[0])} ${f(m[1] - m[2] - 1.1)}h.75l-.1 .22l.1 .22h-.75Z`; }
    if (o.spire && o.cross !== false) { const tip = RQ(0, 0); b.line += `M${S(tip)}l0 -.7`; b.deep += `M${f(tip[0] - 0.1)} ${f(tip[1] - tip[2] - 0.75)}h.2v.2h-.2Z`; }
  };

  // a church tower over the roofs of each lived-in quarter: the highest-standing house that is not a business lot
  const lots = new Set(plan.lots.map((l) => `${l.x},${l.y}`));
  const towers = new Map<string, G.Bldg>();
  plan.bldgs.forEach((bd) => {
    const d = districtOf(bd.x, bd.y);
    if (!['old', 'market', 'podil', 'zar', 'port'].includes(d) || lots.has(`${bd.x},${bd.y}`)) return;
    // clear of the painted places and the shops, which stand taller on the sheet and would hide it
    // (a shop's sprite and its medallion rise well above its lot; the tower itself rises 8 units)
    if (plan.lots.some((l) => Math.abs(l.x - bd.x) < 10 && bd.y - l.y > -20 && bd.y - l.y < 13) || G.CLEARINGS.some(([cx, cy, rx]) => Math.hypot(cx - bd.x, cy - bd.y) < rx + 9)) return;
    const cur = towers.get(d);
    if (!cur || hash(bd.x + 9, bd.y) > hash(cur.x + 9, cur.y)) towers.set(d, bd);
  });
  const isTower = new Set([...towers.values()]);

  plan.bldgs.forEach((bd) => {
    const dist = districtOf(bd.x, bd.y), h0 = hash(bd.x, bd.y), h1 = hash(bd.y, bd.x);
    const works = dist === 'port' || dist === 'sloboda';
    if (isTower.has(bd)) {
      // the church: its nave behind (north of) the bell tower, under slate; the tower in front with a copper spire
      const a = (bd.r * Math.PI) / 180;
      building({ x: bd.x + Math.sin(a) * 4.8, y: bd.y - Math.cos(a) * 4.8, deg: bd.r + 90, hw: 2.5, hh: 1.5, H: 2.7, R: 1.6, gable: true, wi: 3, ri: SLATE, chimney: false, tone: 0.5, storeys: 0 });
      building({ x: bd.x, y: bd.y, deg: bd.r, hw: 1.2, hh: 1.2, H: 5.4, R: 4.2, gable: false, wi: 3, ri: COPPER, chimney: false, spire: true, cross: age !== 'e2soviet', tone: 0.5, storeys: 0 });
      return;
    }
    // the kind of house, by quarter: the old town's narrow merchant houses gable-end to the street (some stepped),
    // the market's new eclectic blocks under mansards with shops below, cottages on Podil and over the river
    // (some of timber), villas on the hill, warehouses of brick by the water and at the works
    const h2 = hash(bd.x * 5, bd.y * 3);
    const kind: Kind = works ? 'warehouse'
      : dist === 'hill' || dist === 'univ' ? 'villa'
      : dist === 'old' ? (bd.w < 2.4 ? (h2 < 0.22 ? 'stepped' : h2 < 0.66 ? 'merchant' : 'town') : h2 < 0.3 ? 'mansard' : 'town')
      : dist === 'market' ? (h2 < 0.5 ? 'mansard' : 'town')
      : dist === 'station' ? (h2 < 0.35 ? 'mansard' : 'town')
      : 'cottage';
    const storeys = { merchant: 3 + (h0 > 0.55 ? 1 : 0), stepped: 3 + (h0 > 0.5 ? 1 : 0), mansard: 3 + (h0 > 0.6 ? 1 : 0), town: 2 + (h0 > 0.45 ? 1 : 0), cottage: 1 + (h0 > 0.62 ? 1 : 0), villa: 2, warehouse: 2 + (h0 > 0.5 ? 1 : 0) }[kind];
    // forty years on, the market, the station and part of the old town have been rebuilt a storey or two higher
    const grown = e2 && (kind === 'mansard' || kind === 'town') && dist !== 'hill' ? (dist === 'old' ? (h0 > 0.5 ? 1 : 0) : 1 + (h1 > 0.6 ? 1 : 0)) : 0;
    const H = PLINTH + (storeys + grown) * STOREY + (h1 - 0.5) * 0.08;
    const burnt = BURNT.some(([cx, cy, r]) => Math.hypot(bd.x - cx, (bd.y - cy) / 0.7) < r + 1.5) || (['port', 'station', 'podil', 'market'].includes(dist) && hash(bd.x * 7, bd.y * 11) < 0.05);
    // 1920–21: shells; from 1922 the burnt lots near the barricades are cleared and still stand empty
    if (burnt && age === 'e2soviet' && hash(bd.x * 2, bd.y * 9) < 0.5) return;
    // in the dense quarters the houses of a row share their party walls: close the plot gaps
    const terrace = dist === 'old' || dist === 'market' || dist === 'podil' || dist === 'zar';
    const hw = bd.w / 2 + (terrace ? 0.27 : 0), hh = bd.h / 2 * (kind === 'cottage' ? 0.85 : 1), Sh = Math.min(hw, hh), Lh = Math.max(hw, hh);
    const front = kind === 'merchant' || kind === 'stepped';
    const wi = kind === 'warehouse' ? BRICK : kind === 'cottage' && h2 > 0.7 ? TIMBER : Math.floor(h1 * 6);
    const ri = kind === 'warehouse' ? SLATE : kind === 'villa' ? (h2 > 0.5 ? SLATE : 0) : bd.k === 2 || (grown && h2 > 0.72) ? SLATE : h0 > 0.7 ? 5 : h0 > 0.4 ? 1 : 0;
    building({
      // cottages were built one by one, by hand: each sits a little askew on its plot
      x: bd.x + (kind === 'cottage' ? (h2 - 0.5) * 0.25 : 0), y: bd.y + (kind === 'cottage' ? (h0 - 0.5) * 0.2 : 0),
      deg: bd.r + (kind === 'cottage' ? (h1 - 0.5) * 7 : kind === 'villa' ? (h2 - 0.5) * 10 : 0), hw, hh, H, storeys,
      // a gable to the street turns the ridge across the plot and steepens it; cottages have low hipped roofs
      R: front ? Math.min(hw * 1.2, 1.2) : kind === 'warehouse' ? Sh * 0.5 : kind === 'cottage' ? Math.min(Sh * 0.7, 0.8) : Math.min(Sh * 0.85, 1),
      ridgeV: front, gable: front || kind === 'warehouse' || (kind === 'town' && Lh / Sh > 1.7), stepped: kind === 'stepped',
      shop: (kind === 'town' || kind === 'mansard' || kind === 'merchant') && h1 > 0.45,
      wi, ri, chimney: kind !== 'warehouse' && h1 > 0.25, tone: hash(bd.x * 3, bd.y * 7), jit: kind === 'cottage' ? 0.09 : 0.05,
      ruin: burnt && age === 'e2civil', mansard: kind === 'mansard' && !(burnt && age === 'e2civil'),
      flag: age === 'e2soviet' && grown > 0 && hash(bd.x * 17, bd.y * 3) > 0.95
    });
    // the works' stacks: a few in the 1870s, many by 1914
    if (kind === 'warehouse' && hash(bd.x * 13, bd.y * 5) > (e2 ? 0.8 : 0.93)) {
      const a = (bd.r * Math.PI) / 180;
      building({ x: bd.x + Math.cos(a) * hw * 0.55, y: bd.y + Math.sin(a) * hw * 0.55 + hh * 0.3, deg: bd.r, hw: 0.3, hh: 0.3, H: H + 3.6, R: 0, gable: false, wi: BRICK, ri: SLATE, chimney: false, tone: 0.5, storeys: 0, stack: true });
    }
  });

  // trees: the villas' gardens on the hill and by the university, the green ring round the old town, the parks
  const plan2 = plan.bldgs;
  const free = (x: number, y: number, r: number) => !plan2.some((bd) => Math.abs(bd.x - x) < bd.w / 2 + r && Math.abs(bd.y - y) < bd.w / 2 + r + 0.4)
    && !G.CLEARINGS.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1);
  const trees: [number, number, number][] = [];
  const garden = (pl: G.Pt[], step: number, keep: number) => {
    const xs = pl.map((p) => p[0]), ys = pl.map((p) => p[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y += step) for (let x = Math.min(...xs); x < Math.max(...xs); x += step) {
      const jx = x + (hash(x, y) - 0.5) * step, jy = y + (hash(y, x) - 0.5) * step, r = 0.55 + hash(jx, jy) * 0.45;
      if (hash(jx + 3, jy) < keep && inside([jx, jy], pl) && free(jx, jy, r)) trees.push([jx, jy, r]);
    }
  };
  garden(G.DISTRICTS.hill.poly, 1.9, 0.8);
  garden(G.DISTRICTS.univ.poly, 2.2, 0.55);
  // fruit trees in the yards behind the cottages of Podil and over the river
  garden(G.DISTRICTS.podil.poly, 2, 0.6);
  garden(G.DISTRICTS.zar.poly, 2, 0.6);
  // the boulevard where the old walls stood: a double row of trees along the ring
  const ring = G.DISTRICTS.old.poly;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], len = Math.hypot(bx - ax, by - ay);
    if (ax > 240 || bx > 240 || (ay < 60 && by < 60 && ax > 170)) continue; // not along the water
    for (let t = 0.8; t < len; t += 1.7) trees.push([ax + ((bx - ax) * t) / len, ay + ((by - ay) * t) / len, 0.72 + hash(t, ax) * 0.25]);
  }
  ([[40, 205, 6, 5], [80, 30, 7, 5], [92, 56, 5, 4]] as const).forEach(([cx, cy, rx, ry]) => {
    for (let y = cy - ry; y <= cy + ry; y += 1.5) for (let x = cx - rx; x <= cx + rx; x += 1.5) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.9) trees.push([x + (hash(x, y) - 0.5) * 0.6, y, 0.6 + hash(y, x) * 0.3]);
  });
  // the avenues: a row of trees on each side wherever the houses leave room
  [1, 2, 3, 4, 8].forEach((ri) => {
    const pts = sampleRoad(G.ROADS[ri], 0.5);
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay);
      acc += len;
      if (acc < 2.2 || len === 0) continue;
      acc = 0;
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      for (const s of [-1, 1]) {
        const x = bx + nx * 1.45 * s, y = by + ny * 1.45 * s, r = 0.5 + hash(x, y) * 0.15;
        if (free(x, y, r * 0.6)) trees.push([x, y, r]);
      }
    }
  });
  const circ = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
  trees.forEach(([x, y, r]) => {
    const z = r * 1.3, b = band(y + r * 0.2);
    shadows += circ(x + z * 0.62, y - z * 0.55, r * 0.95);
    b.crown += circ(x, y - z, r);
    b.crownLit += circ(x - r * 0.2, y - z - r * 0.22, r * 0.68);
    b.crownHi += circ(x - r * 0.38, y - z - r * 0.4, r * 0.28);
  });

  const order = [...bands.keys()].sort((p, q) => p - q).map((k) => bands.get(k)!);
  return { bands: order, shadows, count: plan.bldgs.length, trees: trees.length };
}

const built = new Map<CityAge, ReturnType<typeof buildCity>>();
/** each city is built once, the first time its sheet is opened */
export function cityFor(age: CityAge) {
  let c = built.get(age);
  if (!c) { c = buildCity(age); built.set(age, c); }
  return c;
}
