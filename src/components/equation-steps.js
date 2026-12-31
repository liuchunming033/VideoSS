import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';

// A derivation sheet: earlier steps stay as small lines above, the current step is set
// large, and the margin note plus the symbol glossary follow the active step.
// Everything is derived from scene + context.time; one cue per step keeps the
// composition timeline complete even though the sheet itself does not animate.

// Same spacing rule as text-spotlight: evenly spread, leaving a short final beat.
export function equationStepAt(duration, index, count) {
  return Math.min(duration * index / count, (duration - .9) * (index / Math.max(1, count - 1)));
}

const TRACE_ROW = 16.4;

const styles = `<style>
.va-equation{display:flex;flex:0 0 auto;height:calc(100% - 14px);min-height:0;max-height:calc(100% - 14px);color:var(--va-ink)}
.va-equation .va-equation-paper{position:relative;display:flex;flex:1;flex-direction:column;min-width:0;min-height:0;margin:0;padding:7px 16px 8px 20px;overflow:hidden;border:1px solid var(--va-rule);border-radius:4px;background:var(--va-paper);box-shadow:0 4px 0 var(--va-soft)}
.va-equation .va-equation-paper::before{content:"";position:absolute;top:0;bottom:0;left:9px;width:1px;background:var(--va-rule);opacity:.32}
.va-equation .va-equation-paper>*{flex:none}
.va-equation .va-equation-head{display:flex;align-items:center;gap:10px;min-width:0;padding-bottom:2px;border-bottom:1px solid var(--va-rule)}
.va-equation .va-equation-kicker{flex:none;color:var(--va-accent);font:700 11px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,"Noto Serif CJK SC","Songti SC",serif;letter-spacing:.12em}
.va-equation .va-equation-heading{display:flex;flex:1 1 auto;align-items:center;gap:6px;min-width:0;height:16px;overflow:hidden;color:var(--va-ink);font:700 13.5px/16px "Noto Serif CJK SC","Songti SC","SimSun",Georgia,serif;white-space:nowrap}
.va-equation .va-equation-heading .va-icon{display:block;flex:none}
.va-equation .va-equation-heading-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-equation .va-equation-count{flex:none;margin-left:auto;color:var(--va-muted);font:500 11px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,"Noto Serif CJK SC","Songti SC",serif;font-variant-numeric:tabular-nums;white-space:nowrap}
.va-equation .va-equation-count b{color:var(--va-accent);font-weight:700}
.va-equation .va-equation-trace{display:flex;flex-direction:column;justify-content:flex-end;gap:0;min-width:0;margin:4px 0 0;padding:0;list-style:none}
.va-equation .va-equation-past{display:grid;grid-template-columns:16px minmax(0,1fr);column-gap:6px;align-items:baseline;min-width:0;padding:.5px 0;color:var(--va-muted);font:400 12px/1.28 "Noto Serif CJK SC","Songti SC","SimSun","Times New Roman",Georgia,serif}
.va-equation .va-equation-past-no{text-align:right;color:var(--va-muted);font:500 9.5px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.02em}
.va-equation .va-equation-past-formula{min-width:0;word-break:keep-all;overflow-wrap:anywhere}
.va-equation .va-equation-current{min-width:0;margin-top:2px;padding-top:4px;border-top:2px solid var(--va-accent)}
.va-equation .va-equation-formula{margin:0;color:var(--va-ink);font-family:"Noto Serif CJK SC","Songti SC","SimSun","Times New Roman",Georgia,serif;font-weight:600;line-height:1.14;letter-spacing:.005em;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}
.va-equation .va-equation-note{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:8px;align-items:baseline;min-width:0;margin-top:auto;padding-top:2px}
.va-equation .va-equation-note-key{color:var(--va-accent);font:700 11px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,"Noto Serif CJK SC","Songti SC",serif;letter-spacing:.08em;white-space:nowrap}
.va-equation .va-equation-note-text{margin:0;color:var(--va-ink);font:400 14.5px/1.4 "Noto Serif CJK SC","Songti SC","SimSun",Georgia,serif;white-space:pre-wrap;word-break:normal;overflow-wrap:anywhere}
.va-equation .va-equation-vars{position:relative;min-width:0;margin-top:7px;padding-top:5px;border-top:1px solid var(--va-rule)}
.va-equation .va-equation-vars-title{position:absolute;top:-7px;left:0;padding:0 6px 0 0;background:var(--va-paper);color:var(--va-muted);font:700 10.5px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,"Noto Serif CJK SC","Songti SC",serif;letter-spacing:.12em}
.va-equation .va-equation-var-list{display:grid;grid-template-columns:repeat(var(--va-equation-cols,2),minmax(0,1fr));column-gap:12px;row-gap:1px;min-width:0}
.va-equation .va-equation-var{min-width:0;margin:0 -4px;padding:.5px 4px;border-radius:2px;color:var(--va-muted);font:400 11px/1.3 "Noto Serif CJK SC","Songti SC","SimSun",Georgia,serif;white-space:normal;overflow-wrap:anywhere}
.va-equation .va-equation-var-symbol{margin-right:.4em;color:var(--va-muted);font:700 12.5px/1.3 "Noto Serif CJK SC","Songti SC","SimSun","Times New Roman",Georgia,serif;white-space:nowrap}
.va-equation .va-equation-var[data-active=true]{background:var(--va-soft);color:var(--va-ink)}
.va-equation .va-equation-var[data-active=true] .va-equation-var-symbol{color:var(--va-accent)}
</style>`;

// Display width in half-em units: CJK, Hangul and full-width forms count double.
function glyphUnits(text) {
  let units = 0;
  for (const char of String(text ?? '')) {
    const code = char.codePointAt(0);
    const wide = (code >= 0x1100 && code <= 0x115f) || (code >= 0x2e80 && code <= 0xa4cf) ||
      (code >= 0xac00 && code <= 0xd7a3) || (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe30 && code <= 0xfe6f) || (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0x1f300 && code <= 0x1faff) || code >= 0x20000;
    units += wide ? 2 : 1;
  }
  return units;
}

// Keep a full-width formula to at most two visual lines at the largest size that fits.
// The validation cap is 72 characters; the sizing still degrades gracefully past it.
function formulaSize(text, count) {
  const units = Math.max(1, glyphUnits(text));
  const cap = count >= 5 ? 29 : count === 4 ? 32 : count === 3 ? 36 : 40;
  const oneLine = Math.floor(1320 / units);
  const twoLines = Math.floor(2640 / units);
  const fit = oneLine >= 30 ? oneLine : twoLines;
  return Math.max(19, Math.min(cap, fit));
}

// Match a symbol on identifier boundaries: "n" must not light up inside "mean".
function mentions(text, symbol) {
  if (typeof text !== 'string' || typeof symbol !== 'string') return false;
  const needle = symbol.trim();
  if (!needle) return false;
  for (let from = 0; ;) {
    const at = text.indexOf(needle, from);
    if (at < 0) return false;
    const before = at > 0 ? text.charAt(at - 1) : '';
    const after = text.charAt(at + needle.length);
    if (!/[A-Za-z0-9_]/.test(before) && !/[A-Za-z0-9_]/.test(after)) return true;
    from = at + needle.length;
  }
}

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const count = items.length;
  const duration = Number.isFinite(scene.duration) ? scene.duration : 0;
  // One cue per step (custom enterAt or the default spread) fills the timeline.
  const cues = items.map((item, index) => context.cue({
    at: Number.isFinite(item?.enterAt) ? item.enterAt : equationStepAt(duration, index, count),
    duration: .05,
    preset: 'none'
  }));
  let active = -1;
  cues.forEach((cue, index) => { if (context.time >= cue.at) active = index; });
  const item = active >= 0 ? items[active] : null;
  const variables = (Array.isArray(scene.variables) ? scene.variables : [])
    .filter(variable => variable && typeof variable === 'object' &&
      typeof variable.symbol === 'string' && typeof variable.meaning === 'string');
  // The glossary stays fixed; the symbols used by the current formula switch to active.
  const used = item ? variables.reduce((list, variable, index) => {
    if (mentions(item.title, variable.symbol)) list.push(index);
    return list;
  }, []) : [];

  const total = String(count).padStart(2, '0');
  const number = active >= 0 ? String(active + 1).padStart(2, '0') : '—';
  const trace = items.slice(0, Math.max(0, active)).map((step, index) =>
    `<li class="va-equation-past" data-step-index="${index}">` +
      `<span class="va-equation-past-no" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>` +
      `<span class="va-equation-past-formula">${esc(step.title)}</span></li>`
  ).join('');
  const current = item
    ? `<div class="va-equation-current" data-step-index="${active}">` +
        `<p class="va-equation-formula" style="font-size:${formulaSize(item.title, count)}px">${esc(item.title)}</p></div>`
    : '';
  const note = item
    ? `<div class="va-equation-note" data-step-index="${active}">` +
        `<span class="va-equation-note-key">旁注</span>` +
        `<p class="va-equation-note-text">${esc(item.text ?? '')}</p></div>`
    : '';
  const glossary = variables.length
    ? `<aside class="va-equation-vars" aria-label="符号表">` +
        `<div class="va-equation-vars-title">符号表</div>` +
        `<div class="va-equation-var-list" style="--va-equation-cols:${variables.length}">` +
        variables.map((variable, index) =>
          `<div class="va-equation-var" data-var-index="${index}" data-active="${used.includes(index)}">` +
            `<span class="va-equation-var-symbol">${esc(variable.symbol)}</span>${esc(variable.meaning)}</div>`
        ).join('') +
        `</div></aside>`
    : '';

  return styles +
    `<section class="va-equation" aria-label="公式推导" data-step-index="${active}" data-step-count="${count}"` +
      ` data-has-vars="${variables.length > 0}" data-active-vars="${used.join(',')}">` +
      `<div class="va-equation-paper">` +
        `<header class="va-equation-head">` +
          `<span class="va-equation-kicker">推导记录</span>` +
          `<span class="va-equation-heading">${item ? itemIcon(item,{size:16}) : ''}` +
            `<span class="va-equation-heading-text">${esc(item?.label ?? '')}</span></span>` +
          `<span class="va-equation-count">步骤 <b>${number}</b> / ${total}</span>` +
        `</header>` +
        // Reserve every previous-step line up front so the current formula never jumps.
        `<ol class="va-equation-trace" aria-label="前序推导" style="min-height:${Math.round(Math.max(0, count - 1) * TRACE_ROW * 10) / 10}px">${trace}</ol>` +
        current + note + glossary +
      `</div>` +
    `</section>`;
}
