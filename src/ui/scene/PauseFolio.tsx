// The pause menu as a thing on the desk: the family's leather folio. It opens over the papers, shows that
// the game has already been written down (autosave, a wax seal), and offers the three ways out of the moment.
import { useState } from 'react';
import * as G from '../../engine';
import type { GameState } from '../../engine';
import { FamilyTree } from '../FamilyTree';
import { TEXT_SIZES, type TextSize } from '../typeScale';
import { fz } from '../typeScale';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const PART: Record<string, string> = { form: 'анкета', morning: 'ранок', office: 'день у кабінеті', evening: 'вечір', night: 'ніч', campaign: 'виборча кампанія', elect: 'вибори', ending: 'кінець служби' };

function Leaf({ title, sub, onClick, kind = 'paper' }: { title: string; sub: string; onClick: () => void; kind?: 'paper' | 'leather' }) {
  const dark = kind === 'leather';
  return (
    <button className={'b3d ' + (dark ? 'tx-leather' : 'tx-paper')} onClick={onClick}
      style={{ position: 'relative', width: '100%', minHeight: 60, padding: '12px 16px', textAlign: 'center', cursor: 'pointer', fontFamily: "'Old Standard TT', serif",
        background: dark ? 'linear-gradient(180deg, #3A2A1A, #241A10)' : 'linear-gradient(180deg, #F7EFD8, #E9DDBA)', color: dark ? '#E6D9BC' : '#1F1A14',
        border: dark ? '1px solid #6E531E' : '1px solid #8C7A54', borderRadius: 3, boxShadow: dark ? '0 3px 0 #120c06, inset 0 0 0 3px rgba(176,141,60,0.22)' : '0 3px 0 #6E5A36, 0 6px 10px rgba(0,0,0,0.35)' }}>
      <b style={{ display: 'block', fontSize: fz(18) }}>{title}</b>
      <span style={{ display: 'block', fontSize: fz(12), fontStyle: 'italic', opacity: 0.8 }}>{sub}</span>
    </button>
  );
}

/** «Розмір письма»: a typesetter's specimen strip — three proofs of the same letters, the chosen one ringed in red
 *  pencil. The setting belongs to the reader and is kept apart from the save (typeScale.ts). */
function TextSizeStrip({ value, onChange }: { value: TextSize; onChange: (id: TextSize) => void }) {
  return (
    <div className="tx-paper" role="group" aria-label="Розмір письма" style={{ marginTop: 12, padding: '8px 12px 12px', background: 'linear-gradient(180deg,#F3EAD2,#E9DDBE)', border: '1px solid #8C7A54', color: '#1F1A14' }}>
      <div style={{ fontSize: fz(10), letterSpacing: 2, color: '#5A4630', textAlign: 'center' }}>РОЗМІР ПИСЬМА</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        {TEXT_SIZES.map((o) => {
          const on = o.id === value;
          return (
            <button key={o.id} className="b3d" aria-pressed={on} onClick={() => onChange(o.id)}
              style={{ flex: 1, minHeight: 64, padding: '8px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, cursor: 'pointer', fontFamily: "'Old Standard TT', serif", color: '#1F1A14',
                background: on ? '#FFF6D8' : '#FBF6E6', border: on ? '2px solid #8E2A1F' : '1px solid #8C7A54', borderRadius: on ? '46% 54% 50% 50% / 52% 48% 52% 48%' : 3, boxShadow: on ? '0 0 0 3px rgba(142,42,31,.15)' : '0 2px 0 rgba(31,26,20,.45)' }}>
              {/* the proof itself: fixed sizes, so the three read as a comparison whatever is chosen now */}
              <span aria-hidden="true" style={{ fontSize: `${Math.round(16 * o.fs)}px`, fontWeight: 700, lineHeight: 1 }}>Аа</span>
              <span style={{ fontSize: `${Math.round(11 * o.fs)}px`, fontStyle: 'italic', lineHeight: 1.1 }}>{o.t}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PauseFolio({ s, onClose, onExit, textSize, onTextSize }: { s: GameState; onClose: () => void; onExit: () => void; textSize: TextSize; onTextSize: (id: TextSize) => void }) {
  const [tree, setTree] = useState(false);
  if (tree) return <div style={{ position: 'absolute', inset: 0, zIndex: 96 }}><FamilyTree save={s} onBack={() => setTree(false)} /></div>;
  const name = s.screen === 'form' ? 'Новий рід' : `${G.rankName(s)} ${s.first} ${s.surname}`;
  return (
    <div onClick={onClose} className="m-fade" style={{ position: 'absolute', inset: 0, zIndex: 96, background: 'rgba(8,4,2,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      {/* the folio: dark leather cover with tooled border and brass corners */}
      <div className="m-pop" onClick={(e) => e.stopPropagation()} style={{ position: 'relative', width: '100%', padding: 12, borderRadius: 6, background: 'radial-gradient(120% 90% at 30% 0%, #5A2E22, #3A1C14 60%, #26110B)', border: '2px solid #1A0B06', boxShadow: '0 22px 44px rgba(0,0,0,0.8), inset 0 0 0 3px rgba(200,160,80,0.35), inset 0 0 0 4px rgba(0,0,0,0.5)', fontFamily: "'Old Standard TT', serif" }}>
        {[{ top: -2, left: -2 }, { top: -2, right: -2 }, { bottom: -2, right: -2 }, { bottom: -2, left: -2 }].map((p, i) => <span key={i} aria-hidden="true" style={{ position: 'absolute', ...p, width: 18, height: 18, background: 'linear-gradient(135deg,#F0D78C,#B8913C 55%,#7A5A1E)', border: '1px solid #4A3812', clipPath: ['polygon(0 0,100% 0,0 100%)', 'polygon(0 0,100% 0,100% 100%)', 'polygon(100% 0,100% 100%,0 100%)', 'polygon(0 0,100% 100%,0 100%)'][i] }} />)}
        <div style={{ textAlign: 'center', padding: '4px 0 8px', color: '#E8C878', textShadow: '0 -1px 0 rgba(0,0,0,0.8)' }}>
          <div style={{ fontSize: fz(10), letterSpacing: 3 }}>СПРАВИ РОДУ</div>
          <div style={{ fontFamily: "'Ruslan Display', serif", fontSize: fz(22), lineHeight: 1.1 }}>Рід {s.surname || '—'}</div>
        </div>
        {/* the page: where we are, and the proof it is written down */}
        <div className="tx-paper" style={{ position: 'relative', background: 'linear-gradient(180deg,#F3EAD2,#E9DDBE)', padding: '12px 12px', border: '1px solid #8C7A54', boxShadow: 'inset 0 0 24px rgba(120,90,40,0.3)', color: '#1F1A14' }}>
          <div style={{ fontSize: fz(10), letterSpacing: 2, color: '#5A4630' }}>ЕПОХА {ROMAN[s.era - 1]} · ПОКОЛІННЯ {s.gen}</div>
          <div style={{ fontSize: fz(18), fontWeight: 700, marginTop: 2, paddingRight: 70 }}>{name}</div>
          <div style={{ fontSize: fz(14), fontStyle: 'italic', color: '#5A4630' }}>{s.year} рік · {PART[s.screen] || s.screen}</div>
          <div style={{ marginTop: 8, fontSize: fz(12), lineHeight: 1.35 }}>Гра записується сама після кожного рішення. Можна вийти будь-коли: повернетеся рівно сюди.</div>
          <span aria-hidden="true" style={{ position: 'absolute', right: 10, top: 10, width: 62, height: 62, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: fz(10), fontWeight: 700, letterSpacing: 1, lineHeight: 1.1, color: '#F6E3D0',
            background: 'radial-gradient(circle at 35% 30%, #D2503A, #8E1F12 70%, #5A1008)', boxShadow: '0 3px 5px rgba(0,0,0,0.45), inset 0 2px 3px rgba(255,200,180,0.35), inset 0 -3px 4px rgba(40,0,0,0.5)', transform: 'rotate(-10deg)' }}>ЗАПИ-<br />САНО</span>
        </div>
        <TextSizeStrip value={textSize} onChange={onTextSize} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          <Leaf title="Повернутися до справ" sub="Продовжити з того самого місця" onClick={onClose} />
          {s.screen !== 'form' && <Leaf title="Галерея предків" sub="Родовід і долі всіх голів роду" onClick={() => setTree(true)} />}
          <Leaf kind="leather" title="Вийти до головного меню" sub="Усе вже збережено" onClick={onExit} />
        </div>
      </div>
    </div>
  );
}
