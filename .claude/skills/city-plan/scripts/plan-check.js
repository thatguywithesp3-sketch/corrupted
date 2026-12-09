// Map check for «Corrupted!». Paste into the browser (javascript_tool) with the city map open.
// Reports, in screen pixels: label sizes under 11 px, labels hidden under map buttons and overlays,
// map controls whose touch area is under 44×44, and the current scale of the stage.
// Read-only: it changes nothing on the page.
(() => {
  const MIN_TEXT = 11, MIN_HIT = 44;
  const box = (e) => e.getBoundingClientRect();
  const onScreen = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const hit = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
  const plan = document.querySelector('svg[aria-label="План Порт-Аурума"]');
  if (!plan) return { error: 'відкрийте карту міста: SVG «План Порт-Аурума» не знайдено' };

  // a label's size in design px (the 390-wide stage): its font size in plan units × screen px per unit ÷ stage scale
  const stage = [...document.querySelectorAll('div')].find((d) => d.offsetWidth === 390);
  const k = stage ? box(stage).width / 390 : 1;
  const labels = [...plan.querySelectorAll('text')].map((t) => ({ t: t.textContent.trim(), r: box(t), u: parseFloat(getComputedStyle(t).fontSize), m: ((c) => Math.hypot(c.a, c.b))(t.getScreenCTM() || { a: 1, b: 0 }) }))
    .filter((l) => l.t && onScreen(l.r));
  const px = (l) => +((l.u * l.m) / k).toFixed(1);
  const small = labels.filter((l) => px(l) < MIN_TEXT).sort((a, b) => px(a) - px(b));

  // controls over the plan: everything clickable that is not inside the plan's own SVG layer of art
  const ctrls = [...document.querySelectorAll('button,[role=button],[tabindex="0"]')]
    .map((e) => ({ e, s: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 28), r: box(e) }))
    .filter((c) => onScreen(c.r))
    // only what is really on top at its centre: the office under the map is still laid out but hidden
    .filter((c) => { const t = document.elementFromPoint(c.r.left + c.r.width / 2, c.r.top + c.r.height / 2); return !!t && (c.e === t || c.e.contains(t)); });
  const overlays = ctrls.filter((c) => !plan.contains(c.e));
  const covered = [];
  for (const l of labels) for (const o of overlays) if (hit(l.r, o.r)) { covered.push(`«${l.t}» під «${o.s}»`); break; }
  const tiny = ctrls.filter((c) => Math.min(c.r.width, c.r.height) < MIN_HIT).map((c) => `${Math.round(c.r.width)}×${Math.round(c.r.height)} ${c.s}`);

  return {
    stageScale: +k.toFixed(3),
    labels: labels.length,
    under11: small.length,
    smallest: small.slice(0, 10).map((l) => `${px(l)} px ${l.t}`),
    labelsUnderControls: covered.slice(0, 10),
    controls: ctrls.length,
    under44: tiny.slice(0, 12),
    verdict: small.length || covered.length ? 'є що виправити' : 'підписи й зони в нормі'
  };
})()
