// The game: engine state + UI state → view-model → era template.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import * as G from '../engine';
import type { GameState } from '../engine';
import { DcView, type DcNode } from './dc/DcView';
import { buildView, freshUi, type UiState } from './view/buildView';
import { MainMenu } from './MainMenu';
import { Onboarding } from './Onboarding';
import { injectTextures } from './textures';
import { injectMotion } from './motion';
import { Ledger } from './scene/Ledger';
import { NightScene } from './scene/NightScene';
import { Newspaper } from './scene/Newspaper';
import { FamilyStrip } from './scene/FamilyStrip';
import { FamilyAlbum, MeterInfo, MeterLegend } from './scene/Family';
import { WindowLight, phaseOf } from './scene/WindowLight';
import { Panorama, type PanoKind } from './scene/Panorama';
import { Chronicle } from './scene/Chronicle';
import { MeterPops } from './scene/MeterPops';
import { DeskProps, PhoneRing, StampSlip } from './scene/DeskProps';
import { DreamPick } from './scene/DreamPick';
import { skin, skinOf } from './skin';
import { CityMap } from './scene/CityMap';
import { PauseFolio } from './scene/PauseFolio';
import { DayDone } from './scene/DayDone';
import { LOCAL_FONT_ERAS } from './fonts';

const MAP_SCREENS = new Set(['morning', 'office', 'evening']);
injectTextures();
injectMotion();
import v1 from '../data/views/era1.json';
import v2 from '../data/views/era2.json';
import v3 from '../data/views/era3.json';
import v4 from '../data/views/era4.json';
import v5 from '../data/views/era5.json';
import v6 from '../data/views/era6.json';
import v7 from '../data/views/era7.json';
import { fz, textVars, loadTextSize, saveTextSize, type TextSize } from './typeScale';

interface EraView { fonts: string[]; css: string; root: DcNode }
const VIEWS = [v1, v2, v3, v4, v5, v6, v7] as unknown as EraView[];
/** Eras whose evening / night / family are hand-built React scenes plugged into the template. */
/** eras that run on Era I's skeleton: its view template with the React scenes slotted in (the era's own theme and texts on top) */
const SCENE_ERAS = new Set([1, 2]);

/** Replace template blocks with slots for the React scenes (evening ledger, night report, HUD family rail). */
function withSlots(root: DcNode): DcNode {
  const r = JSON.parse(JSON.stringify(root)) as DcNode & { ch: DcNode[] };
  const slot = (name: string): DcNode => ({ t: 'e', n: 'dc-slot', a: { name }, ch: [] });
  const isFlexMain = (n: DcNode) => n.t === 'e' && /flex: 1/.test(n.a.style || '');
  r.ch.forEach((n) => {
    if (n.t !== 'if') return;
    if (n.v === '{{isEvening}}') n.ch = [slot('evening')];
    if (n.v === '{{isMorning}}') n.ch = [slot('morning')];
    if (n.v === '{{isNight}}' && n.ch.some(isFlexMain)) n.ch = [slot('night')];
    if (n.v === '{{hudOn}}' && n.ch.length >= 2) n.ch.splice(1, 0, slot('family'));
    if (n.v === '{{albumOn}}') n.ch = [slot('album')];
    if (n.v === '{{infoOn}}') n.ch = [slot('info')];
  });
  // after the last document the office shows the day's register (the template's office block stays for the papers)
  const oi = r.ch.findIndex((n) => n.t === 'if' && n.v === '{{isOffice}}');
  if (oi >= 0) r.ch.splice(oi + 1, 0, { t: 'if', v: '{{isDayDone}}', ch: [slot('daydone')] } as DcNode);
  // the meter legend in the HUD: a React block instead of the template rows
  const legend = (n: DcNode): boolean => n.t === 'e' && n.ch.some((c) => c.t === 'e' && c.ch.some((x) => x.t === 'x' && /ЩО ОЗНАЧАЄ КОЖНА ШКАЛА/.test(x.v)));
  const swap = (n: DcNode) => { if (n.t === 'x') return; n.ch = n.ch.map((c) => (legend(c) ? slot('legend') : c)); n.ch.forEach(swap); };
  swap(r);
  // motion hooks: the document card arrives (and is keyed by the document), the stamp bites
  const mark = (n: DcNode) => {
    if (n.t === 'x') return;
    if (n.t === 'e' && /transform: rotate\(\{\{L\.docRot\}\}\)/.test(n.a.style || '')) { n.a.class = ((n.a.class || '') + ' m-doc-in').trim(); n.a['data-k'] = '{{docKey}}'; }
    if (n.t === 'if' && n.v === '{{isDialog}}') n.ch.forEach((c) => { if (c.t === 'e') { c.a.class = ((c.a.class || '') + ' m-doc-in').trim(); c.a['data-k'] = '{{docKey}}'; } });
    n.ch.forEach(mark);
  };
  mark(r);
  stampSlots(r);
  endingSheet(r, true);
  // zoning: the pencilled resolution («На розгляд. — К.», Era II) gets its own strip at the top of the paper; the
  // letterhead under it moves down instead of running into the scribble
  const pencil = (n: DcNode) => {
    if (n.t === 'x') return;
    const i = n.ch.findIndex((c) => c.t === 'if' && c.v === '{{L.pencil}}');
    if (i >= 0) {
      // the letterhead (it may sit inside a condition): the first element after the scribble with the double rule under it
      const find = (m: DcNode): Extract<DcNode, { t: 'e' }> | null => { if (m.t === 'x') return null; if (m.t === 'e' && /border-bottom: 3px double/.test(m.a.style || '')) return m; for (const c of m.ch) { const f = find(c); if (f) return f; } return null; };
      const head = n.ch.slice(i + 1).map(find).find(Boolean);
      if (head) head.a.style = (head.a.style || '') + '; margin-top: {{pencilGap}}';
      (n.ch[i] as Extract<DcNode, { t: 'if' }>).ch.forEach((c) => { if (c.t === 'e') c.a.style = (c.a.style || '').replace('top: 6px', 'top: 4px').replace('font-size: 16px', 'font-size: 14px').replace('rotate(-10deg)', 'rotate(-5deg)'); });
    }
    n.ch.forEach(pencil);
  };
  pencil(r);
  dialogZones(r);
  // the objects on the desk lie inside the desk's own layer, right over the blotter and under everything else
  // (the template root is an isolated stacking context, so outside it they would paint over the HUD and the papers)
  r.ch.splice(r.ch.findIndex((n) => n.t === 'if' && n.v === '{{L.blotter}}') + 1, 0, slot('desk'));
  // texture pass: every pressable object gets the material it is made of (leather, paper, brass)
  const DARK = /#1F1A14|#2E261C|#14161F|#2C2C2E|#5E1A12|#3A2A1A/i, LIGHT = /#F7F0DE|#E9E1C2|#EFE4C8|#FFFDF6|#F4EAD0/i;
  const tex = (n: DcNode) => {
    if (n.t === 'x') return;
    if (n.t === 'e' && /\bb3d\b/.test(n.a.class || '') && !/tx-/.test(n.a.class || '')) {
      const bg = (/background(?:-color)?: ([^;]+)/.exec(n.a.style || '') || [])[1] || '';
      const add = bg === '{{o.bg}}' ? '{{o.tx}}' : DARK.test(bg) ? 'tx-leather' : LIGHT.test(bg) ? 'tx-paper' : /#E2C374|#B8913C/.test(bg) ? 'tx-brass' : '';
      if (add) n.a.class = n.a.class + ' tx-auto ' + add;
    }
    n.ch.forEach(tex);
  };
  tex(r);
  // the family folio (pause menu) is its own object at the head of the HUD: a leather-bound book with brass
  // corners, set apart from the brass plaque so a thumb on the portrait or the money never opens it by mistake.
  // The year moves from the plaque into the generation line.
  const yr = (n: DcNode): boolean => n.t === 'e' && n.ch.some((c) => c.t === 'e' && c.ch.some((x) => x.t === 'x' && x.v === 'РІК'));
  const E = (n: string, style: string, ch: DcNode[] = [], a: Record<string, string> = {}): DcNode => ({ t: 'e', n, a: { style, ...a }, ch });
  const line = (top: number) => E('span', `position: absolute; left: 13px; right: 13px; top: ${top}px; height: 2.5px; border-radius: 2px; background: linear-gradient(180deg, #F2D98E, #9A7630); box-shadow: 0 1px 0 rgba(0,0,0,0.6)`);
  const corner = (pos: string, clip: string) => E('span', `position: absolute; ${pos}; width: 10px; height: 10px; background: linear-gradient(135deg, #F0D78C, #B8913C 55%, #7A5A1E); clip-path: ${clip}`);
  const folio = E('button', 'position: relative; flex-shrink: 0; width: 54px; align-self: stretch; min-height: 48px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; cursor: pointer; font-family: inherit; color: #F0D78C; background: radial-gradient(120% 120% at 30% 0%, #6B4429 0%, #4A2D1A 55%, #2E1B0D 100%); border: 1.5px solid #1A0F07; border-radius: 4px; box-shadow: 0 3px 0 #120A04, 0 5px 9px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,220,160,0.25)', [
    E('span', 'position: absolute; inset: 3px; border: 1px dashed rgba(240,215,140,0.4); border-radius: 2px; pointer-events: none'),
    corner('top: -1px; left: -1px', 'polygon(0 0,100% 0,0 100%)'), corner('top: -1px; right: -1px', 'polygon(0 0,100% 0,100% 100%)'),
    corner('bottom: -1px; left: -1px', 'polygon(0 0,0 100%,100% 100%)'), corner('bottom: -1px; right: -1px', 'polygon(100% 0,0 100%,100% 100%)'),
    line(10), line(17), line(24),
    E('span', 'position: relative; padding-bottom: 6px; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-shadow: 0 -1px 0 rgba(0,0,0,0.8)', [{ t: 'x', v: 'МЕНЮ' }])
  ], { onClick: '{{openMenu}}', 'aria-label': 'Меню · справи роду', class: 'b3d' });
  const menuize = (n: DcNode): boolean => {
    if (n.t === 'x') return false;
    const i = n.ch.findIndex((c) => c.t === 'e' && c.ch.some(yr));
    if (i >= 0) {
      const plaque = n.ch[i] as Extract<DcNode, { t: 'e' }>;
      plaque.ch = plaque.ch.filter((c) => !yr(c));
      const gen = (m: DcNode) => { if (m.t === 'x') { if (m.v === 'Покоління {{genLabel}}') m.v = '{{yearLabel}} р. · Покоління {{genLabel}}'; return; } m.ch.forEach(gen); };
      gen(plaque);
      n.ch.splice(i, 0, folio);
      return true;
    }
    return n.ch.some(menuize);
  };
  menuize(r);
  // effect pills become little enamel tokens: domed, rimmed, with a lit top edge
  const tok = (n: DcNode) => { if (n.t === 'x') return; if (n.t === 'e' && /border-radius: 11px; background: \{\{/.test(n.a.style || '')) n.a.class = ((n.a.class || '') + ' tok').trim(); n.ch.forEach(tok); };
  tok(r);
  // the blotter is real leather: a painted tile in the same engraving style, over the old dotted colour
  const blot = r.ch[0];
  if (blot && blot.t === 'if') blot.ch.forEach((c) => { if (c.t === 'e' && /tx-leather/.test(c.a.class || '')) c.a.style = (c.a.style || '').replace(/background-image: [^;]+; background-size: [^;]+;/, "background-image: {{deskImg}}; background-size: {{deskSize}};"); });
  // Era II: the letter becomes a telephonogram (the medium 'phone' reuses the letter's paper). The wax seal gives way
  // to the reception's violet «ПРИЙНЯТО», a numbered heading with the time goes on top, the photo comes from the
  // personal file, and the clerk who took the call signs it instead of the caller.
  const phone = (n: DcNode): boolean => {
    if (n.t === 'x') return false;
    if (n.t === 'if' && n.v === '{{dg.isLetter}}') {
      const paper = (n.ch[0] as Extract<DcNode, { t: 'e' }>).ch.find((c) => c.t === 'e' && /background-color: #F3E9D2/.test(c.a.style || '')) as Extract<DcNode, { t: 'e' }> | undefined;
      if (!paper) return true;
      const si = paper.ch.findIndex((c) => c.t === 'e' && c.ch.some((x) => x.t === 'x' && x.v === '{{dg.initial}}'));
      if (si >= 0) {
        const seal = paper.ch[si];
        const stamp = E('div', 'position: absolute; right: 10px; top: 10px; padding: 2px 7px; border: 2px solid #5B3F8C; border-radius: 3px; color: #5B3F8C; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; transform: rotate(-7deg); opacity: 0.8; mix-blend-mode: multiply', [{ t: 'x', v: 'ПРИЙНЯТО' }]);
        paper.ch.splice(si, 1, { t: 'if', v: '{{dg.notPhone}}', ch: [seal] } as DcNode, { t: 'if', v: '{{dg.isPhone}}', ch: [stamp] } as DcNode);
      }
      const head = E('div', 'margin: -4px 0 10px; padding-bottom: 6px; border-bottom: 1.5px solid #1F1A14; color: #1F1A14', [
        E('div', 'font-size: 12px; font-weight: 700; letter-spacing: 2.5px', [{ t: 'x', v: 'ТЕЛЕФОНОГРАМА № {{dg.phNo}}' }]),
        E('div', 'font-size: 11px; color: #5A4630; margin-top: 2px', [{ t: 'x', v: 'Передав: {{dg.name}} · о {{dg.phTime}}' }])
      ]);
      paper.ch.splice(si >= 0 ? si + 2 : 0, 0, { t: 'if', v: '{{dg.isPhone}}', ch: [head] } as DcNode);
      const words = (m: DcNode) => { if (m.t === 'x') { if (m.v === 'ФОТОАТЕЛЬЄ «АУРУМ»') m.v = '{{dg.studio}}'; else if (m.v === '— {{dg.sign}}') m.v = '{{dg.signLine}}'; return; } m.ch.forEach(words); };
      words(paper);
      return true;
    }
    return n.ch.some(phone);
  };
  phone(r);
  // the state's sign on letterheads and the patron's letters follows the power (stateArms in skin.ts)
  const armsOf = (n: DcNode) => {
    if (n.t === 'x') { if (n.v === 'КАНЦЕЛЯРІЯ ГУБЕРНАТОРА ВАЛЬДОРІЇ') n.v = '{{armsLabel}}'; return; }
    if (n.t === 'e' && n.n === 'img' && n.a.src === 'art/brand/romei-arms.png') { n.a.src = '{{armsSrc}}'; n.a.alt = '{{armsAlt}}'; n.a.style = (n.a.style || '') + '; filter: {{armsFilter}}'; }
    n.ch.forEach(armsOf);
  };
  armsOf(r);
  // the prototype's inkwell peeked out from under the HUD as a black circle at the right edge (the desk props replace it)
  const ink = (n: DcNode) => { if (n.t !== 'x') { n.ch = n.ch.filter((c) => !(c.t === 'e' && /top: \{\{inkTop\}\}/.test(c.a.style || ''))); n.ch.forEach(ink); } };
  ink(r);
  // the name plate: long ranks («Бургомістерка», «Прокураторка») cut the name off, so the rank gets its own small line
  const plate = (n: DcNode): boolean => {
    if (n.t === 'x') return false;
    const i = n.ch.findIndex((c) => c.t === 'e' && /white-space: nowrap/.test(c.a.style || '') && c.ch.length === 1 && c.ch[0].t === 'x' && c.ch[0].v === '{{plateName}}');
    if (i >= 0) {
      (n.ch[i] as Extract<DcNode, { t: 'e' }>).ch = [{ t: 'x', v: '{{plateWho}}' }];
      n.ch.splice(i, 0, E('span', 'font-size: 10px; font-weight: 700; letter-spacing: 1.2px; color: #4A3712; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 0 rgba(255,240,200,0.5)', [{ t: 'x', v: '{{plateRank}}' }]));
      return true;
    }
    return n.ch.some(plate);
  };
  plate(r);
  // the old "Family N" pill squeezed into the name plate
  const drop = (n: DcNode) => { if (n.t !== 'x') n.ch = n.ch.filter((c) => !(c.t === 'e' && c.a['aria-label'] === 'Родинний альбом')); if (n.t !== 'x') n.ch.forEach(drop); };
  drop(r);
  return r;
}
const SLOTTED = new Map<number, DcNode>();
/** the closed paper: a React slip above the next document instead of the template's hidden stamped sheet (shown only
 *  over a paper document: a letter, a call or a chat has no room for it, see «Зони інтерфейсу» in CLAUDE.md) */
function stampSlots(r: DcNode) {
  const slot = (name: string): DcNode => ({ t: 'e', n: 'dc-slot', a: { name }, ch: [] });
  const walk = (n: DcNode) => {
    if (n.t === 'x') return;
    if (n.t === 'if' && n.v === '{{hasStamp}}') { n.ch = [slot('stamp')]; return; }
    n.ch.forEach(walk);
  };
  walk(r);
}
/** The final sheet of a service: it scrolls inside itself when it is long (the will and the heir no longer run off the
 *  paper), the line under the stamp is hidden when the ending has none, and the era's closing words are a note in
 *  ink at the foot of the sheet, not a dark bar that reads like a button. On the shared skeleton (eras I–II) the
 *  note's words come from the view (`eraNote`), so Era II does not close with Era I's «1914 · Позолочений вік». */
function endingSheet(r: DcNode, shared: boolean) {
  const txt = (n: DcNode): string => (n.t === 'x' ? n.v : n.ch.map(txt).join(''));
  const walk = (n: DcNode, parent: DcNode | null) => {
    if (n.t === 'x') return;
    if (n.t === 'if' && n.v === '{{isEnding}}') n.ch.forEach((c) => { if (c.t === 'e') c.a.style = (c.a.style || '') + '; overflow-y: auto; overscroll-behavior: contain'; });
    if (n.t === 'if' && n.v === '{{eraOver}}') {
      n.ch.forEach((c) => {
        if (c.t !== 'e' || !/margin-top: auto/.test(c.a.style || '')) return;
        c.a.style = 'margin-top: 4px; padding: 8px 6px 2px; border-top: 1px dashed currentColor; display: flex; flex-direction: column; gap: 3px; text-align: center; opacity: 0.85';
        const spans = c.ch.filter((x) => x.t === 'e') as Extract<DcNode, { t: 'e' }>[];
        const look = ['font-size: 10px; letter-spacing: 2px; text-transform: uppercase', "font-style: italic; font-size: 15px; font-weight: 700", 'font-style: italic; font-size: 12px; line-height: 1.35'];
        spans.forEach((sp, i) => { sp.a.style = look[i] || look[2]; if (shared) sp.ch = [{ t: 'x', v: ['{{eraNote.top}}', '{{eraNote.big}}', '{{eraNote.sub}}'][i] || '' }]; });
      });
      return;
    }
    // the line under the stamp (the ending's text): hidden when it is empty
    if (n.t === 'e' && parent && parent.t !== 'x' && parent.t !== 'if' && n.ch.length === 1 && txt(n) === '{{endText}}') {
      const i = parent.ch.indexOf(n); parent.ch[i] = { t: 'if', v: '{{endText}}', ch: [n] } as DcNode; return;
    }
    n.ch.forEach((c) => walk(c, n));
  };
  walk(r, null);
}
/** Zones of a conversation screen (letter, telephonogram, call, chat): the message area scrolls inside itself and
 *  never paints over the answers; the answers panel is its own layer at the bottom with a soft edge above it
 *  (a long telephonogram used to run under «Що сказати в трубку», its clerk's line showing through). */
function dialogZones(r: DcNode) {
  const walk = (n: DcNode) => {
    if (n.t === 'x') return;
    if (n.t === 'if' && n.v === '{{isDialog}}') {
      n.ch.forEach((screen) => {
        if (screen.t !== 'e') return;
        screen.ch.forEach((c) => {
          if (c.t === 'if' && /\{\{dg\.is(Letter|Call|Chat)\}\}/.test(c.v)) c.ch.forEach((area) => { if (area.t === 'e' && /flex: 1; min-height: 0/.test(area.a.style || '')) { area.a.style += '; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; padding-bottom: 14px'; area.ch.forEach((x) => { if (x.t === 'e' && !/flex: 1/.test(x.a.style || '')) x.a.style = (x.a.style || '') + '; flex-shrink: 0'; }); } });
          if (c.t === 'e' && /\{\{dg\.optsBg\}\}/.test(c.a.style || '')) c.a.style += '; position: relative; z-index: 1; box-shadow: 0 -10px 16px rgba(0,0,0,0.45)';
        });
      });
      return;
    }
    n.ch.forEach(walk);
  };
  walk(r);
}
/** eras III–VII keep their own templates; only the closed-paper slips, the final sheet and the dialog zones are adjusted */
function withStampSlot(root: DcNode): DcNode {
  const r = JSON.parse(JSON.stringify(root)) as DcNode;
  stampSlots(r);
  endingSheet(r, false);
  dialogZones(r);
  return r;
}
const rootFor = (era: number) => {
  if (!SCENE_ERAS.has(era)) { if (!SLOTTED.has(era)) SLOTTED.set(era, withStampSlot(VIEWS[era - 1].root)); return SLOTTED.get(era)!; }
  // every scene era shares Era I's template (the skeleton); the era brings its own look values (theme.look) and CSS
  if (!SLOTTED.has(era)) SLOTTED.set(era, withSlots(VIEWS[0].root));
  return SLOTTED.get(era)!;
};

const SAVE_KEY = 'corrupted.save.v1';
const W = 390, H = 844;

const newSeed = () => (Date.now() ^ (Math.random() * 1e9)) >>> 0;
function readSave(): GameState | null {
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const s = JSON.parse(G.renameLegacy(raw)); if (s && s.v === 1) return s; } } catch { /* no storage */ }
  return null;
}

/** Inject the era's fonts and texture CSS once per era. */
function useEraAssets(era: number) {
  useEffect(() => {
    const V = VIEWS[era - 1];
    const id = 'era-assets';
    document.getElementById(id)?.remove();
    const box = document.createElement('div');
    box.id = id;
    if (!LOCAL_FONT_ERAS.has(era)) V.fonts.forEach((href) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; box.appendChild(l); });
    const st = document.createElement('style'); st.textContent = V.css; box.appendChild(st);
    document.head.appendChild(box);
  }, [era]);
}

/** Phone-shaped screen scaled to fit the window. */
function useFitScale() {
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const f = () => setK(Math.min(window.innerWidth / W, window.innerHeight / H));
    f(); window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return k;
}

export function Game() {
  const [s, setS] = useState<GameState>(() => readSave() || G.newGame(newSeed()));
  const [hasSave, setHasSave] = useState(() => !!readSave());
  const [mode, setMode] = useState<'menu' | 'play'>('menu');
  const [ui, setUiState] = useState<UiState>(freshUi);
  useEffect(() => { if (mode !== 'play') return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setHasSave(true); } catch { /* ignore */ } }, [s, mode]);
  useEraAssets(s.era);
  const k = useFitScale();

  const run = useCallback((f: (x: GameState) => GameState) => {
    setS((x) => { try { return f(x); } catch (e) { console.warn(e); return x; } });
    setUiState((u) => ({ ...u, pend: null, pendD: null }));
  }, []);
  const setUi = useCallback((p: Partial<UiState>) => setUiState((u) => ({ ...u, ...p })), []);
  // the last evening, to show the year's changes on the night report
  const eve = useRef<GameState | null>(null);
  if (s.screen === 'evening') eve.current = s;
  const scenes = SCENE_ERAS.has(s.era);
  // the city between parts of the day: a panorama before the paper and before the dark ledger
  const [pano, setPano] = useState<PanoKind | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [textSize, setTextSizeRaw] = useState<TextSize>(loadTextSize);
  const setTextSize = (id: TextSize) => { setTextSizeRaw(id); saveTextSize(id); };
  const prevScreen = useRef<string | null>(null);
  useEffect(() => {
    if (mode !== 'play') { prevScreen.current = null; return; }
    const was = prevScreen.current; prevScreen.current = s.screen;
    if (was === s.screen) return;
    if (s.screen === 'morning') setPano('morning');
    else if (s.screen === 'evening') setPano('evening');
  }, [s.screen, mode]);
  const view = useMemo(() => {
    // the chronicle between eras has no document view of its own
    const v = buildView({ s: s.screen === 'chronicle' ? { ...s, screen: 'morning' } : s, ui, run, setUi });
    v.openMenu = () => setPaused(true);
    if (scenes) v.slots = {
      morning: s.screen === 'morning' ? <Newspaper s={s} run={run} v={v} fresh={!pano} /> : null,
      evening: s.screen === 'evening' ? <Ledger key={s.year} s={s} run={run} fresh={!pano} /> : null,
      night: s.screen === 'night' ? <NightScene key={s.year} s={s} run={run} before={eve.current} /> : null,
      daydone: G.officeDone(s) ? <DayDone s={s} run={run} onMap={() => { if (!s.city || s.city.v !== G.CITY_V) run(G.ensureCity); setMapOpen(true); }} /> : null,
      family: <FamilyStrip s={s} onOpen={() => setUi({ album: true })} onMap={MAP_SCREENS.has(s.screen) ? () => { if (!s.city || s.city.v !== G.CITY_V) run(G.ensureCity); setMapOpen(true); } : undefined} />,
      album: ui.album ? <FamilyAlbum s={s} onClose={() => setUi({ album: false })} /> : null,
      info: ui.info ? <MeterInfo s={s} m={ui.info} onClose={() => setUi({ info: null })} /> : null,
      legend: <MeterLegend s={s} open={(m) => setUi({ info: m })} />,
      stamp: null,
      desk: s.screen === 'office' && !G.officeDone(s) && !v.isDialog && !ui.hudOpen && !ui.album && !ui.info ? <DeskProps props={skin(s).props} /> : null
    };
    // the closed paper above the next one, in every era (a carbon copy, a fax, a sent mail, a chat bubble…)
    // zoning: the slip belongs to the free leather above a paper document, never on a letter, a call or a chat
    v.slots = { ...(v.slots || {}), stamp: v.hasStamp && s.lastDec && !v.isDialog ? <StampSlip era={s.era} no={v.paperNo} answer={s.lastDec.t} word={v.stampT} S={v.S} k={v.docKey} lift={v.L && v.L.folder ? 16 : 0} /> : null };
    return v;
  }, [s, ui, run, setUi, scenes, pano]);
  useEffect(() => { if (!MAP_SCREENS.has(s.screen)) setMapOpen(false); }, [s.screen]);

  return (
    // the frame keeps its 390×844 layout box and is only scaled visually, so it overflows the screen: `clip` (and the
    // reset on scroll for older browsers) stops focus or a scrollTo from ever scrolling the stage and shifting the game up
    <div onScroll={(e) => { e.currentTarget.scrollTop = 0; e.currentTarget.scrollLeft = 0; }} style={{ position: 'fixed', inset: 0, background: '#0b0a08', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'clip' }}>
      <div className={'era-' + (mode === 'menu' || s.screen === 'form' ? 1 : s.era) + ' skin-' + skinOf(s)} style={{ position: 'relative', width: W, height: H, transform: `scale(${k})`, transformOrigin: 'center', flexShrink: 0, ...(textVars(textSize) as CSSProperties) }}>
        {mode === 'menu' ? (
          <MainMenu save={hasSave ? s : null} onContinue={() => setMode('play')} onNew={() => { try { localStorage.removeItem('corrupted.form.step'); } catch { /* no storage */ } setS(G.newGame(newSeed())); setUiState(freshUi()); setMode('play'); }} />
        ) : (
          <>
            {s.screen === 'form' ? <Onboarding s={s} run={run} /> : s.screen === 'chronicle' ? <Chronicle key="chron" s={s} run={run} /> : <DcView root={rootFor(s.era)} view={view} />}
            {scenes && s.era === 2 && s.screen === 'office' && view.isDialog && <PhoneRing k={String(view.docKey)} />}
            {/* the end of an era: the heir and the family's goal in the new era are chosen together (every era) */}
            {s.screen === 'ending' && ui.dreamFor && s.ending?.eraOver && <DreamPick s={s} heirId={ui.dreamFor} onBack={() => setUi({ dreamFor: null })} onPick={(d) => { const id = ui.dreamFor!; setUi({ dreamFor: null }); run((x) => G.pickHeir(x, id, d)); }} />}
            {s.screen === 'form' && <button className="b3d" aria-label="Меню" onClick={() => setPaused(true)} style={{ position: 'absolute', left: 8, top: 8, zIndex: 80, padding: '4px 8px', fontSize: fz(12), letterSpacing: 1.5, fontWeight: 700, fontFamily: "'Old Standard TT', serif", border: '1px solid #6E531E', borderRadius: 3, background: 'linear-gradient(180deg,#3A2A1A,#241A10)', color: '#E6D9BC', cursor: 'pointer' }}>МЕНЮ</button>}
          </>
        )}
        {mode === 'play' && scenes && s.screen !== 'form' && <WindowLight phase={phaseOf(s.screen)} />}
        {mode === 'play' && scenes && <MeterPops s={s} on={s.screen === 'office' && !ui.hudOpen} />}
        {mode === 'play' && mapOpen && s.city && <div style={{ position: 'absolute', inset: 0, zIndex: 86 }}><CityMap s={s} run={run} focus={null} onClose={() => setMapOpen(false)} /></div>}
        {mode === 'play' && paused && <PauseFolio s={s} textSize={textSize} onTextSize={setTextSize} onClose={() => setPaused(false)} onExit={() => { setPaused(false); setMode('menu'); }} />}
        {mode === 'play' && pano && <Panorama key={pano + s.year} s={s} kind={pano} onDone={() => setPano(null)} />}
        <div id="overlay-root" style={{ position: 'absolute', inset: 0, zIndex: 85, pointerEvents: 'none' }} />
        <div className="room-light" />
      </div>
    </div>
  );
}
