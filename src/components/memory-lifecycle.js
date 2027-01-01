import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// memory-lifecycle: resident context + on-demand store. When the context window
// would exceed capacity, non-keep entries move to the store; kept entries stay.
export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  if (items.length < 2) return '';
  const d = scene.duration;
  const at = round(d * .5), dur = round(Math.min(d - at, Math.max(.3, d * .28)));
  const cue = context.cue({at, duration: dur, preset: 'none'});
  const p = clamp((context.time - at) / dur);
  const phase = context.time < at ? 'before' : p >= 1 ? 'after' : 'offloading';
  const moved = p >= .5;
  const total = items.reduce((s, x) => s + Number(x.value), 0);
  const keptTotal = items.filter(x => x.keep).reduce((s, x) => s + Number(x.value), 0);
  const usage = total + (keptTotal - total) * (1 - (1 - p) ** 3);
  const keep = items.filter(x => x.keep), off = items.filter(x => !x.keep);
  const ctxItems = moved ? keep : items;
  const row = (x, i) => '<div class="va-ml-row" data-entry-index="' + i + '" data-keep="' + Boolean(x.keep) + '" data-state="' + (moved && !x.keep ? 'stored' : 'resident') + '">' + itemIcon(x, {size: 12}) + '<span class="va-ml-name">' + esc(x.title) + '</span><span class="va-ml-tokens">' + Number(x.value) + '</span></div>';
  const ctxRows = ctxItems.map((x, i) => row(x, items.indexOf(x))).join('');
  const storeRows = moved ? off.map((x, i) => row(x, items.indexOf(x))).join('') : '';
  return '<style>' +
    '.va-memory-lifecycle{display:flex;flex-direction:column;gap:9px;flex:none;height:300px;max-height:100%;min-width:0;padding:12px 14px 11px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}.va-memory-lifecycle *{box-sizing:border-box}' +
    '.va-memory-lifecycle .va-ml-head{display:flex;flex:none;justify-content:space-between;align-items:baseline;gap:10px}.va-memory-lifecycle .va-ml-eyebrow{color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em}.va-memory-lifecycle .va-ml-usage{color:var(--va-muted);font:600 10.5px/1.25 ui-monospace,monospace}.va-memory-lifecycle .va-ml-usage b{color:var(--va-ink);font-weight:750}' +
    '.va-memory-lifecycle .va-ml-meter{flex:none;height:8px;border-radius:4px;background:color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));overflow:hidden}.va-memory-lifecycle .va-ml-meter i{display:block;height:100%;width:' + round(Math.min(1, usage / Number(scene.capacity)) * 100) + '%;border-radius:4px;background:' + (usage > Number(scene.capacity) ? 'var(--va-accent)' : 'var(--va-secondary)') + '}' +
    '.va-memory-lifecycle .va-ml-body{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.88fr);gap:10px;flex:1;min-height:0}.va-memory-lifecycle .va-ml-panel{display:flex;flex-direction:column;min-width:0;min-height:0;padding:7px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:4px;background:var(--va-paper);overflow:hidden}.va-memory-lifecycle .va-ml-panel-head{display:flex;flex:none;justify-content:space-between;gap:6px;margin-bottom:5px;color:var(--va-muted);font-size:9.5px;font-weight:750;letter-spacing:.05em;white-space:nowrap}.va-memory-lifecycle .va-ml-panel-head b{color:var(--va-ink)}' +
    '.va-memory-lifecycle .va-ml-list{display:flex;flex:1;flex-direction:column;gap:3px;min-height:0;overflow:hidden}.va-memory-lifecycle .va-ml-row{display:flex;align-items:center;gap:5px;flex:1 1 0;min-height:0;padding:2px 4px;border-left:2px solid color-mix(in srgb,var(--va-secondary) 55%,var(--va-paper));border-radius:0 2px 2px 0;background:color-mix(in srgb,var(--va-soft) 26%,var(--va-paper));font-size:11px;line-height:1.25;overflow:hidden}.va-memory-lifecycle .va-ml-row[data-state="stored"]{border-left:2px dashed color-mix(in srgb,var(--va-rule) 65%,var(--va-muted));background:transparent}.va-memory-lifecycle .va-ml-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:650}.va-memory-lifecycle .va-ml-tokens{flex:none;margin-left:auto;color:var(--va-muted);font:650 10px/1.2 ui-monospace,monospace;font-variant-numeric:tabular-nums}.va-memory-lifecycle .va-ml-empty{display:flex;align-items:center;justify-content:center;flex:1;color:var(--va-muted);font-size:10.5px;text-align:center}.va-memory-lifecycle .va-ml-foot{flex:none;color:var(--va-muted);font-size:10.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.va-memory-lifecycle .va-ml-foot b{color:var(--va-ink)}' +
    '</style>' +
    '<div class="va-memory-lifecycle" data-memory-phase="' + phase + '" data-capacity="' + Number(scene.capacity) + '" data-context-tokens="' + round(usage) + '" data-kept-tokens="' + keptTotal + '" data-offloaded-count="' + off.length + '" role="group" aria-label="分层记忆的驻留、转存与失效">' +
    '<div class="va-ml-head"><span class="va-ml-eyebrow">MEMORY LIFECYCLE</span><span class="va-ml-usage">常驻 <b>' + round(usage) + '</b> / 上限 ' + Number(scene.capacity) + ' tokens</span></div>' +
    '<div class="va-ml-meter" aria-hidden="true"><i></i></div>' +
    '<div class="va-ml-body"><div class="va-ml-panel"><div class="va-ml-panel-head"><span>常驻上下文</span><span><b>' + ctxItems.length + '</b> 条</span></div><div class="va-ml-list">' + ctxRows + '</div></div>' +
    '<div class="va-ml-panel"><div class="va-ml-panel-head"><span>按需存储</span><span><b>' + (moved ? off.length : 0) + '</b> 条</span></div><div class="va-ml-list">' + (moved ? storeRows : '<div class="va-ml-empty">尚未转存</div>') + '</div></div></div>' +
    '<div class="va-ml-foot">' + (moved ? '已把 <b>' + off.length + '</b> 条按需记忆转存；只保留 <b>' + keep.length + '</b> 条常驻' : '容量水位上升，准备按需转存') + ' · 常驻 ' + keptTotal + ' / 按需 ' + (total - keptTotal) + ' tokens</div></div>';
}
