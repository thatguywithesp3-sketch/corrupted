// Can the goals of Era II be reached? Plays first lives of Era II (from 1914) with a careful bot that chases one goal.
// Usage: npm run sim:goals2 -- [lives=300] [cityMoves=2] [greed=2.5]
// Targets (Max, 7.12): a place in power 35–45%, untouchable 45–55%, the trust 25–35%, the summit 10–15%;
// a life cut short by a collapse in 15–25% of cases.
import { playGoalLife2, type GoalBot } from '../src/sim/bot';
import { getEra, RULES, rankName } from '../src/engine';

const N = Number(process.argv[2] || 300), CM = Number(process.argv[3] ?? 2), GREED = Number(process.argv[4] || 2.5);
const deep = (t: any, o: any) => { for (const k in o) { if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && t[k]) deep(t[k], o[k]); else t[k] = o[k]; } };
if (process.env.RULES) deep(RULES, JSON.parse(process.env.RULES));

const pct = (x: number) => ((100 * x) / N).toFixed(1).padStart(5) + '%';
const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${pct(v).trim()}`).join(' · ');
console.log(`${N} first lives of Era II per goal · city moves/yr ${CM} · greed ${GREED}`);
for (const dream of [0, 1, 2, 3] as const) {
  const g: GoalBot = { dream, greed: GREED, cityMoves: CM };
  const ends: Record<string, number> = {}, rank = [0, 0, 0, 0];
  let ok = 0, years = 0, collapse = 0, trust = 0, endYear = 0, clean = 0, threat = 0;
  for (let i = 0; i < N; i++) {
    const s = playGoalLife2(2000 + i, g);
    if (!s.ending) continue;
    if (s.ending.dream) ok++;
    if (s.ending.kind === 'collapse') collapse++;
    if (s.industry) trust++;
    ends[s.ending.title] = (ends[s.ending.title] || 0) + 1;
    years += s.served; rank[s.rank]++; endYear += s.year; clean += s.clean; threat += s.threat;
  }
  console.log(`\n${getEra(2).dreams[dream].t.padEnd(24)} GOAL ${pct(ok)} · collapse ${pct(collapse).trim()} · years ${(years / N).toFixed(1)} (to ${(endYear / N).toFixed(0)}) · rank ${rank.map((x) => pct(x).trim()).join('/')} · clean ${(clean / N).toFixed(0)} · threat ${(threat / N).toFixed(0)}${dream === 0 ? ` · trust ${pct(trust).trim()}` : ''}`);
  console.log('   ends: ' + top(ends));
}
void rankName;
