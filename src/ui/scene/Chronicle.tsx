// The chronicle between Era I and Era II: front pages of the city paper with one decision on each (now the page of
// July 1914; the same component can show the later pages). The paper tells the story by itself: «Вісник Порт-Аурума»
// with the imperial arms, the bare «Аурумська правда» (arms cut out, the Valdorian ribbon in 1918), the red «Трибуна
// праці». Picking an option stamps the consequence on the page; the button turns the page or starts the service.
import { useState, type CSSProperties } from 'react';
import * as G from '../../engine';
import type { GameState } from '../../engine';
import { INK, MUTE, RED, SERIF } from './parts';
import { ARMS_INK, newsSrc } from '../skin';
import { fz } from '../typeScale';

type Run = (f: (x: GameState) => GameState) => void;

const PAPER: Record<G.ChronPage['paper'], { bg: string; title: string; font: string; band?: string; ink: string; sub: string }> = {
  visnyk: { bg: '#F1E8CF', title: 'ВІСНИК ПОРТ-АУРУМА', font: "'Ruslan Display', serif", ink: INK, sub: 'ЩОДЕННА ГАЗЕТА МІСТА · ЗАСНОВАНА 1801' },
  pravda: { bg: '#E8E1CC', title: 'АУРУМСЬКА ПРАВДА', font: "'Old Standard TT', serif", ink: INK, sub: 'ГАЗЕТА ВІЛЬНОГО ПОРТ-АУРУМА' },
  tribuna: { bg: '#E3DAC2', title: 'ТРИБУНА ПРАЦІ', font: "'Ruslan Display', serif", band: '#A3241A', ink: '#F4E9D0', sub: 'ОРГАН МІСЬКОЇ РАДИ ТРУДОВИХ ДЕПУТАТІВ' }
};
const LABEL: Record<string, string> = { p: 'влада', n: 'народ', s: 'система', i: 'ризик', cash: 'брудні', clean: 'чисті', floor: 'під підлогою' };
const good = (k: string, v: number) => (k === 'i' ? v < 0 : v > 0);
const CSS = `
@keyframes chr-in { from { opacity: 0; transform: translateY(40px) rotate(2.5deg) scale(.97); } to { opacity: 1; transform: rotate(var(--tilt)); } }
@keyframes chr-stamp { 0% { opacity: 0; transform: scale(1.6) rotate(-14deg); } 60% { opacity: 1; transform: scale(.94) rotate(-8deg); } 100% { opacity: 1; transform: scale(1) rotate(-8deg); } }
@keyframes chr-fade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
`;

export function Chronicle({ s, run }: { s: GameState; run: Run }) {
  const pages = G.chronPages(s), step = s.chron?.step ?? 0, page = pages[step];
  // two steps, like a stamp in the office: a tap marks a choice (another tap changes it), the button below records it
  const [sel, setSel] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  if (!page) return null;
  const P = PAPER[page.paper], last = step === pages.length - 1;
  const o = picked === null ? null : page.opts[picked];
  const next = () => { if (picked === null) { if (sel !== null) setPicked(sel); return; } const i = picked; setPicked(null); setSel(null); run((x) => G.chronPick(x, i)); };
  const tilt = step % 2 ? '0.6deg' : '-0.5deg';
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 60, background: 'radial-gradient(ellipse at 50% 0%, #4A3420, #1A120A 70%)', display: 'flex', flexDirection: 'column', fontFamily: SERIF, color: INK, overflow: 'hidden' }}>
      <style>{CSS}</style>
      {/* the years of the chronicle */}
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 16px 8px', color: '#E6D9BC' }}>
        <span style={{ fontSize: fz(10), letterSpacing: 2, fontWeight: 700, opacity: 0.75 }}>ХРОНІКА РОДУ {s.surname.toUpperCase()}</span>
        {pages.map((p, i) => (
          <span key={p.year} style={{ fontSize: fz(12), fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: i === step ? '#B8913C' : 'transparent', color: i === step ? '#1F1A14' : i < step ? '#B8A77E' : '#6E604A', border: '1px solid ' + (i <= step ? '#B8913C' : '#4A3E2C') }}>{p.year}</span>
        ))}
      </div>

      {/* the front page */}
      <div key={step} className="tx-paper" style={{ ['--tilt' as string]: tilt, position: 'relative', flex: 1, minHeight: 0, margin: '4px 12px 0', background: P.bg, boxShadow: '0 16px 30px rgba(0,0,0,.7), inset 0 0 40px rgba(130,100,50,.25)', transform: `rotate(${tilt})`, animation: 'chr-in .55s cubic-bezier(.2,.8,.2,1) both', display: 'flex', flexDirection: 'column', overflow: 'hidden' } as CSSProperties}>
        {/* masthead */}
        <div style={{ flexShrink: 0, padding: '12px 12px 8px', background: P.band || 'transparent', color: P.band ? P.ink : INK, textAlign: 'center', borderBottom: `3px double ${P.band ? '#3A0E08' : INK}` }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {page.paper === 'visnyk' && <img src="art/brand/romei-arms.png" alt="" style={{ height: 34 }} />}{page.paper === 'tribuna' && <img src="art/brand/srs-emblem.png" alt="" style={{ height: 34, filter: ARMS_INK }} />}
            {/* «Аурумська правда» (1917–1919): the imperial arms are gone and nothing has replaced them yet, so the masthead stands bare */}
            <span style={{ fontFamily: P.font, fontSize: fz(page.paper === 'pravda' ? 24 : 20), fontWeight: 700, letterSpacing: page.paper === 'pravda' ? 1 : 0.3, lineHeight: 1.05, whiteSpace: 'nowrap' }}>{P.title}</span>
            {page.paper === 'visnyk' && <img src="art/brand/romei-arms.png" alt="" style={{ height: 34 }} />}{page.paper === 'tribuna' && <img src="art/brand/srs-emblem.png" alt="" style={{ height: 34, filter: ARMS_INK }} />}
          </div>
          <div style={{ marginTop: 4, display: 'flex', justifyContent: 'space-between', fontSize: fz(10), letterSpacing: 1.5, opacity: 0.8 }}>
            <span>{P.sub}</span><span>{page.year}</span>
          </div>
          {page.year === 1918 && <div aria-label="вальдорська стрічка" style={{ marginTop: 4, height: 6, background: 'linear-gradient(180deg, #5B9BD5 0 33%, #1F1A14 33% 66%, #E8C33A 66%)' }} />}
        </div>

        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '8px 12px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: fz(10), letterSpacing: 2, fontWeight: 700, color: RED }}>{page.kicker}</div>
          <div style={{ fontSize: fz(22), fontWeight: 700, lineHeight: 1.12 }}>{page.h}</div>
          <img src={newsSrc({ era: 2, year: page.year }, page.art)} alt="" style={{ width: '100%', aspectRatio: '2.2 / 1', objectFit: 'cover', border: `1px solid ${INK}`, filter: `grayscale(${0.15 + step * 0.22}) sepia(${0.35 + step * 0.1}) contrast(1.05)` }} />
          <div style={{ fontSize: fz(14), lineHeight: 1.35 }}>{page.lead}</div>

          {o === null ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <div style={{ fontSize: fz(10), letterSpacing: 2, fontWeight: 700, color: MUTE }}>ЩО РОБИТЬ {s.first.toUpperCase()} {s.surname.toUpperCase()}</div>
              {page.opts.map((x, i) => (
                <button key={i} className="b3d" aria-pressed={sel === i} onClick={() => setSel(i)} style={{ minHeight: 48, padding: '8px 12px', textAlign: 'left', fontFamily: SERIF, fontSize: fz(16), fontWeight: 700, color: INK, background: sel === i ? '#FFF3C4' : '#FBF6E6', border: `${sel === i ? 2.5 : 1.5}px solid ${sel === i ? RED : INK}`, boxShadow: sel === i ? '0 0 0 3px rgba(184,50,42,.18), 0 2px 0 rgba(31,26,20,.6)' : '0 2px 0 rgba(31,26,20,.6)', opacity: sel === null || sel === i ? 1 : 0.6, transition: 'opacity .2s, background .2s', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4, animation: `chr-fade .4s ease-out ${0.25 + i * 0.08}s both` }}>
                  <span>{x.t}</span>
                  {/* what the choice means, before it is made */}
                  <span style={{ fontSize: fz(13), fontWeight: 400, fontStyle: 'italic', lineHeight: 1.3, color: MUTE }}>{x.sub}</span>
                  <span style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {Object.entries(x.d).filter(([, v]) => v).map(([k, v]) => (
                      <span key={k} style={{ fontSize: fz(12), fontWeight: 700, padding: '0 6px', borderRadius: 8, color: good(k, v!) ? '#1E5A34' : '#8E1F12', background: good(k, v!) ? 'rgba(63,138,90,.14)' : 'rgba(184,50,42,.12)' }}>{LABEL[k]} {v! > 0 ? '+' : '−'}{Math.abs(v!)}</span>
                    ))}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ position: 'relative', marginTop: 4, padding: '12px 12px 12px', border: `1.5px solid ${INK}`, background: 'rgba(255,255,255,.35)', animation: 'chr-fade .35s ease-out both' }}>
              <div style={{ fontSize: fz(16), fontWeight: 700, paddingRight: 84 }}>{o.t}</div>
              <div style={{ marginTop: 4, fontSize: fz(14), fontStyle: 'italic', lineHeight: 1.35 }}>{o.b}</div>
              <span aria-hidden="true" style={{ position: 'absolute', right: 8, top: 8, padding: '2px 8px', border: `2px double ${RED}`, color: RED, fontSize: fz(12), fontWeight: 700, letterSpacing: 1, mixBlendMode: 'multiply', animation: 'chr-stamp .45s cubic-bezier(.2,.8,.2,1) both' }}>ЗАПИСАНО</span>
            </div>
          )}
        </div>
      </div>

      {/* turn the page */}
      <div style={{ flexShrink: 0, padding: '12px 12px 16px' }}>
        {(() => { const on = o !== null || sel !== null; return (
        <button className="b3d" disabled={!on} onClick={next} style={{ width: '100%', minHeight: 52, padding: '12px 16px', fontFamily: SERIF, fontSize: fz(16), fontWeight: 700, textAlign: 'center', color: on ? '#1F1A14' : '#8A7A5A', background: on ? 'linear-gradient(180deg,#E8CB7A,#B8913C 60%,#9A7630)' : 'linear-gradient(180deg,#3A2E1E,#2A2016)', border: '1.5px solid #6E531E', borderRadius: 4, cursor: on ? 'pointer' : 'default', boxShadow: on ? '0 3px 0 #5A4012' : 'none' }}>
          {o === null ? (sel === null ? 'Оберіть, що робить голова роду' : 'Підписати: «' + page.opts[sel].t + '»') : last ? (pages[0].year === G.CHRONICLE[0].year ? `До служби: ${page.year} →` : 'До ранку →') : `Далі: ${pages[step + 1].year} →`}
        </button>
        ); })()}
      </div>
    </div>
  );
}
