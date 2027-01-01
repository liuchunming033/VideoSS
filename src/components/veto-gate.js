import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// veto-gate: independent scores stay visible; a hard gate can veto the final
// result regardless of how high the scores are.
export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const gate = scene.gate && typeof scene.gate === 'object' ? scene.gate : null;
  if (items.length < 2 || !gate) return '';
  const d = scene.duration;
  const start = round(d * .05), step = round(d * .7 / items.length);
  const cues = items.map((_, i) => context.cue({at: i === 0 ? 0 : round(start + i * step), duration: i === 0 ? .01 : round(Math.min(.45, step * .7)), preset: 'none'}));
  const gateAt = round(d * .74);
  const gateCue = context.cue({at: gateAt, duration: round(Math.min(.4, d - gateAt)), preset: 'none'});
  const gateShown = context.time >= gateAt;
  const verdict = !gateShown ? 'pending' : gate.triggered ? 'fail' : 'pass';
  const rows = items.map((x, i) => {
    const revealed = context.time >= (i === 0 ? 0 : round(start + i * step));
    const op = i === 0 ? 1 : revealed ? cues[i].progress : 0;
    const v = clamp(Number(x.value), 0, 100);
    return '<div class="va-vg-row" data-score-index="' + i + '" data-revealed="' + revealed + '" style="opacity:' + round(op) + '">' +
      '<div class="va-vg-row-head">' + itemIcon(x, {size: 13}) + '<span>' + esc(x.title) + '</span><b>' + round(v) + '</b></div>' +
      '<div class="va-vg-track"><i style="width:' + round(v) + '%"></i></div>' +
      (x.text ? '<span class="va-vg-row-note">' + esc(x.text) + '</span>' : '') + '</div>';
  }).join('');
  const gateText = gate.triggered ? '触发 · 一票否决' : '未触发 · 正常放行';
  return '<style>' +
    '.va-veto-gate{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:16px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}.va-veto-gate *{box-sizing:border-box}' +
    '.va-veto-gate .va-vg-scores{display:flex;flex-direction:column;gap:7px;min-width:0;min-height:0;padding:11px 13px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));overflow:hidden}.va-veto-gate .va-vg-eyebrow{flex:none;color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em}.va-veto-gate .va-vg-rows{display:flex;flex:1;flex-direction:column;justify-content:center;gap:9px;min-height:0}' +
    '.va-veto-gate .va-vg-row{min-width:0}.va-veto-gate .va-vg-row-head{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;font-weight:700;line-height:1.25;white-space:nowrap}.va-veto-gate .va-vg-row-head span{min-width:0;overflow:hidden;text-overflow:ellipsis}.va-veto-gate .va-vg-row-head b{margin-left:auto;font:750 14px/1 ui-monospace,monospace;font-variant-numeric:tabular-nums}.va-veto-gate .va-vg-track{height:7px;margin-top:4px;border-radius:4px;background:color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));overflow:hidden}.va-veto-gate .va-vg-track i{display:block;height:100%;border-radius:4px;background:var(--va-secondary)}.va-veto-gate .va-vg-row-note{display:block;margin-top:2px;color:var(--va-muted);font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.va-veto-gate .va-vg-gate{display:flex;flex-direction:column;justify-content:center;min-width:0;min-height:0;padding:15px 15px 13px;border:1.5px solid color-mix(in srgb,var(--va-rule) 52%,var(--va-paper));border-radius:6px;background:var(--va-paper);overflow:hidden}.va-veto-gate[data-veto-gate-verdict="fail"] .va-vg-gate{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}.va-veto-gate[data-veto-gate-verdict="pass"] .va-vg-gate{border-color:var(--va-secondary)}.va-veto-gate .va-vg-gate-label{color:var(--va-muted);font-size:10px;font-weight:750;letter-spacing:.08em}.va-veto-gate .va-vg-gate-title{margin-top:4px;color:var(--va-ink);font-size:17px;font-weight:750;line-height:1.25;overflow-wrap:anywhere}.va-veto-gate .va-vg-gate-state{margin-top:8px;color:var(--va-muted);font-size:11.5px;font-weight:650}.va-veto-gate[data-veto-gate-verdict="fail"] .va-vg-gate-state{color:var(--va-accent)}.va-veto-gate[data-veto-gate-verdict="pass"] .va-vg-gate-state{color:var(--va-secondary)}.va-veto-gate .va-vg-stamp{margin-top:12px;display:inline-flex;align-self:flex-start;padding:5px 14px;border:2px solid currentColor;border-radius:3px;font:800 26px/1.1 Georgia,"Times New Roman",serif;letter-spacing:.08em;transform:rotate(-3deg);color:var(--va-muted)}.va-veto-gate[data-veto-gate-verdict="fail"] .va-vg-stamp{color:var(--va-accent)}.va-veto-gate[data-veto-gate-verdict="pass"] .va-vg-stamp{color:var(--va-secondary)}.va-veto-gate .va-vg-gate-note{margin-top:9px;color:var(--va-muted);font-size:11px;line-height:1.4;overflow-wrap:anywhere}' +
    '</style>' +
    '<div class="va-veto-gate" data-veto-gate-verdict="' + verdict + '" data-gate-triggered="' + Boolean(gate.triggered) + '" data-score-count="' + items.length + '" role="group" aria-label="独立门禁与否决结果">' +
    '<div class="va-vg-scores"><div class="va-vg-eyebrow">INDEPENDENT SCORES</div><div class="va-vg-rows">' + rows + '</div></div>' +
    '<div class="va-vg-gate"><div class="va-vg-gate-label">HARD GATE</div><div class="va-vg-gate-title">' + esc(gate.label) + '</div>' +
    '<div class="va-vg-gate-state">' + (gateShown ? gateText : '等待门禁检查') + '</div>' +
    '<div class="va-vg-stamp" data-stamp="' + verdict + '">' + (verdict === 'pending' ? '待判定' : verdict === 'fail' ? '否决' : '放行') + '</div>' +
    (gate.text ? '<div class="va-vg-gate-note">' + esc(gate.text) + '</div>' : '') + '</div></div>';
}
