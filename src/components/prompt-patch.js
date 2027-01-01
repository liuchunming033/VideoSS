import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon, hasIcon} from '../visuals/index.js';

// prompt-patch: feedback-driven, in-place instruction revision. The original
// sentence stays on screen; an arriving failure receipt highlights and then
// adds/rewrites only the sentences it targets. The weight card never changes.
// Pure function of context.time.

const MODE_LABEL = {keep: '保留', add: '新增', replace: '改写'};
const PATCH_TITLE = {
  original: '原文待命',
  patching: '回执到达 · 原位修订',
  revising: '按回执继续修订',
  patched: '修订完成 · 权重未动'
};

const css = `<style>
.va-prompt-patch{--va-pp-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-pp-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:14px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-pp-sans);text-align:left}
.va-prompt-patch *{box-sizing:border-box}
.va-prompt-patch .va-pp-main{display:flex;flex-direction:column;min-width:0;min-height:0;padding:11px 13px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper))}
.va-prompt-patch .va-pp-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;margin-bottom:6px}
.va-prompt-patch .va-pp-head-title{color:var(--va-ink);font-size:11px;font-weight:750;letter-spacing:.06em;white-space:nowrap}
.va-prompt-patch .va-pp-head-meta{min-width:0;color:var(--va-muted);font-size:10px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-prompt-patch .va-pp-head-meta b{color:var(--va-ink);font-weight:750;font-variant-numeric:tabular-nums}
.va-prompt-patch .va-pp-list{display:flex;flex:1 1 auto;flex-direction:column;justify-content:center;gap:4px;min-height:0;min-width:0;overflow:hidden}
.va-prompt-patch .va-pp-row{min-width:0;padding:4px 9px 5px;border:1px solid color-mix(in srgb,var(--va-rule) 32%,var(--va-paper));border-left:3px solid color-mix(in srgb,var(--va-rule) 35%,var(--va-paper));border-radius:0 4px 4px 0;background:var(--va-paper);overflow:hidden}
.va-prompt-patch .va-pp-row[data-line-mode="add"]{border-left-color:color-mix(in srgb,var(--va-secondary) 60%,var(--va-paper))}
.va-prompt-patch .va-pp-row[data-line-mode="replace"]{border-left-color:color-mix(in srgb,var(--va-accent) 60%,var(--va-paper))}
.va-prompt-patch .va-pp-row[data-line-state="patched"][data-line-mode="replace"]{background:color-mix(in srgb,var(--va-accent) 5%,var(--va-paper))}
.va-prompt-patch .va-pp-row[data-line-state="patched"][data-line-mode="add"]{background:color-mix(in srgb,var(--va-secondary) 6%,var(--va-paper))}
.va-prompt-patch .va-pp-row[data-line-state="patching"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-accent) 32%,var(--va-paper))}
.va-prompt-patch .va-pp-row-head{display:flex;align-items:center;gap:5px;min-width:0;line-height:1.25;white-space:nowrap}
.va-prompt-patch .va-pp-num{flex:none;color:var(--va-muted);font:650 9px/1.2 var(--va-pp-mono);font-variant-numeric:tabular-nums}
.va-prompt-patch .va-pp-title{display:inline-flex;align-items:center;gap:4px;min-width:0;color:var(--va-ink);font-size:11.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis}
.va-prompt-patch .va-pp-title .va-icon{flex:none;display:block}
.va-prompt-patch .va-pp-mode{flex:none;margin-left:auto;padding:1px 5px;border:1px solid color-mix(in srgb,var(--va-rule) 45%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:9.5px;font-weight:750;line-height:1.2}
.va-prompt-patch .va-pp-row[data-line-mode="add"] .va-pp-mode{border-color:color-mix(in srgb,var(--va-secondary) 55%,var(--va-paper));color:var(--va-secondary)}
.va-prompt-patch .va-pp-row[data-line-mode="replace"] .va-pp-mode{border-color:color-mix(in srgb,var(--va-accent) 55%,var(--va-paper));color:var(--va-accent)}
.va-prompt-patch .va-pp-row[data-line-state="patched"] .va-pp-mode{color:var(--va-ink);border-color:var(--va-ink)}
.va-prompt-patch .va-pp-link{flex:none;color:var(--va-muted);font:600 9px/1.2 var(--va-pp-mono);white-space:nowrap}
.va-prompt-patch .va-pp-row[data-line-state="patching"] .va-pp-link,.va-prompt-patch .va-pp-row[data-line-state="patched"] .va-pp-link{color:var(--va-accent)}
.va-prompt-patch .va-pp-text{display:grid;margin-top:2px;min-height:15px;color:var(--va-ink);font-size:11.5px;font-weight:500;line-height:1.4;overflow-wrap:anywhere}
.va-prompt-patch .va-pp-text>*{grid-area:1/1;min-width:0}
.va-prompt-patch .va-pp-keep{color:var(--va-ink)}
.va-prompt-patch .va-pp-old{color:var(--va-muted)}
.va-prompt-patch .va-pp-old-live{text-decoration:line-through;text-decoration-thickness:1px}
.va-prompt-patch .va-pp-new{display:inline-block;padding:0 4px;border-radius:2px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.va-prompt-patch .va-pp-new-add{background:color-mix(in srgb,var(--va-secondary) 14%,var(--va-paper));color:var(--va-ink)}
.va-prompt-patch .va-pp-new-replace{background:color-mix(in srgb,var(--va-accent) 13%,var(--va-paper));color:var(--va-ink)}
.va-prompt-patch .va-pp-plus{margin-right:3px;color:var(--va-secondary);font-weight:750}
.va-prompt-patch .va-pp-slot{display:inline-block;padding:0 6px;border:1px dashed color-mix(in srgb,var(--va-rule) 48%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:10.5px;font-weight:500}
.va-prompt-patch .va-pp-side{display:flex;flex-direction:column;min-width:0;min-height:0;padding:4px 0 2px}
.va-prompt-patch .va-pp-eyebrow{flex:none;color:var(--va-accent);font-size:10.5px;font-weight:750;line-height:1.3;letter-spacing:.09em}
.va-prompt-patch .va-pp-phase{flex:none;margin-top:5px;color:var(--va-ink);font-size:19px;font-weight:780;line-height:1.22}
.va-prompt-patch .va-pp-receipt{flex:none;margin-top:10px;padding:7px 9px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-left:3px solid color-mix(in srgb,var(--va-rule) 45%,var(--va-paper));border-radius:0 4px 4px 0;background:var(--va-paper)}
.va-prompt-patch .va-pp-receipt[data-arrived="true"]{border-color:color-mix(in srgb,var(--va-accent) 42%,var(--va-paper));border-left-color:var(--va-accent)}
.va-prompt-patch .va-pp-receipt-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;color:var(--va-muted);font-size:10px;font-weight:700;white-space:nowrap}
.va-prompt-patch .va-pp-receipt-head b{color:var(--va-accent);font:750 9.5px/1.2 var(--va-pp-mono)}
.va-prompt-patch .va-pp-receipt-name{display:inline-flex;align-items:center;gap:4px;min-width:0}
.va-prompt-patch .va-pp-receipt-name .va-icon{flex:none;display:block}
.va-prompt-patch .va-pp-receipt p{display:-webkit-box;margin-top:4px;overflow:hidden;color:var(--va-ink);font-size:11px;line-height:1.4;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.va-prompt-patch .va-pp-receipt[data-arrived="false"] p{color:var(--va-muted);font-weight:500}
.va-prompt-patch .va-pp-hit{display:block;margin-top:3px;color:var(--va-accent);font-size:9.5px;font-weight:700;line-height:1.25}
.va-prompt-patch .va-pp-weight{flex:none;margin-top:9px;padding:7px 9px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:4px;background:var(--va-paper)}
.va-prompt-patch .va-pp-weight-head{display:flex;align-items:center;justify-content:space-between;gap:8px;color:var(--va-muted);font-size:10px;font-weight:700;line-height:1.2;white-space:nowrap}
.va-prompt-patch .va-pp-lock{padding:1px 5px;border:1px solid color-mix(in srgb,var(--va-secondary) 55%,var(--va-paper));border-radius:2px;color:var(--va-secondary);font-size:9px;font-weight:750}
.va-prompt-patch .va-pp-weight-val{display:flex;align-items:baseline;gap:6px;margin-top:3px}
.va-prompt-patch .va-pp-weight-val b{color:var(--va-ink);font:750 20px/1 var(--va-pp-mono);font-variant-numeric:tabular-nums}
.va-prompt-patch .va-pp-weight-val span{color:var(--va-muted);font-size:9.5px;font-weight:600}
.va-prompt-patch .va-pp-weight-bar{height:5px;margin-top:5px;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 18%,var(--va-paper));overflow:hidden}
.va-prompt-patch .va-pp-weight-bar i{display:block;height:100%;border-radius:2px;background:color-mix(in srgb,var(--va-secondary) 70%,var(--va-paper))}
.va-prompt-patch .va-pp-note{flex:none;margin-top:auto;padding-top:8px;border-top:1px solid var(--va-rule);color:var(--va-muted);font-size:10.5px;line-height:1.4}
.va-prompt-patch .va-pp-note b{color:var(--va-ink);font-weight:700}
</style>`;

function finite(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function cue(context, at, length, limit) {
  if (!context || typeof context.cue !== 'function') return;
  const max = finite(limit, 0);
  if (!(max > 0.05)) return;
  let start = clamp(finite(at, 0), 0, Math.max(0, max - 0.05));
  let duration = finite(length, 0);
  if (!(duration > 0)) return;
  start = Math.floor(start * 1000) / 1000;
  duration = Math.floor(Math.min(duration, max - start) * 1000) / 1000;
  if (duration < 0.001) return;
  try {
    context.cue({at: start, duration, preset: 'none'});
  } catch (error) {
    // Rendering stays a pure time function even if a host rejects an event.
  }
}

function shortText(value, fallback, limit = 240) {
  const text = value === undefined || value === null ? '' : String(value).trim();
  return (text || fallback).slice(0, limit);
}

function extraIcon(value) {
  return value && typeof value === 'object' && value.icon && hasIcon(value.icon) ? itemIcon(value, {size: 12}) : '';
}

function normalizeFeedback(scene, items, duration) {
  const raw = scene.feedback;
  let list = [];
  if (typeof raw === 'string') list = [{text: raw}];
  else if (Array.isArray(raw)) {
    list = raw.map(entry => (typeof entry === 'string' ? {text: entry} : entry)).filter(entry => entry && typeof entry === 'object');
  } else if (raw && typeof raw === 'object') list = [raw];
  list = list.slice(0, 6);
  if (!list.length) {
    items.forEach((item, index) => {
      if (item.mode === 'keep') return;
      list.push({
        text: item.mode === 'add' ? '失败回执：缺少必要约束，需要在指令中补上一句。' : '失败回执：原句导致偏差，需要在原位改写。',
        line: index,
        synthetic: true
      });
    });
  }
  const count = Math.max(1, list.length);
  const mapped = list.map((entry, order) => {
    let at = Number(entry.at);
    if (!Number.isFinite(at)) at = duration * (0.24 + 0.48 * order / count);
    at = clamp(at, 0, Math.max(0, duration - 0.15));
    let rawLines = [];
    if (Array.isArray(entry.lines)) rawLines = entry.lines;
    else if (Array.isArray(entry.targets)) rawLines = entry.targets;
    else if (entry.line !== undefined) rawLines = [entry.line];
    else if (entry.index !== undefined) rawLines = [entry.index];
    let lines = rawLines.map(Number).filter(Number.isFinite).map(value => Math.trunc(value));
    lines = [...new Set(lines.filter(index => index >= 0 && index < items.length && items[index].mode !== 'keep'))].sort((a, b) => a - b);
    return {
      text: shortText(entry.text ?? entry.message ?? entry.error, '失败回执已到达。'),
      icon: entry.icon,
      at,
      lines,
      order
    };
  });
  mapped.sort((a, b) => a.at - b.at || a.order - b.order);
  mapped.forEach((entry, index) => { entry.order = index; });

  const covered = new Set();
  mapped.forEach(entry => entry.lines.forEach(line => covered.add(line)));
  const spare = items.map((item, index) => (item.mode === 'keep' ? -1 : index)).filter(index => index >= 0 && !covered.has(index));
  let cursor = 0;
  mapped.forEach(entry => {
    if (entry.lines.length) return;
    while (cursor < spare.length && covered.has(spare[cursor])) cursor += 1;
    if (cursor < spare.length) {
      entry.lines = [spare[cursor]];
      covered.add(spare[cursor]);
      cursor += 1;
    }
  });
  mapped.forEach((entry, index) => {
    const next = index + 1 < mapped.length ? mapped[index + 1].at : duration;
    const room = Math.max(0.05, next - entry.at);
    let span = Math.min(0.7, room * 0.55);
    span = Math.max(0.06, span);
    entry.dur = Math.max(0.05, Math.min(span, duration - entry.at));
  });
  return mapped;
}

export function render(scene, context) {
  const s = scene && typeof scene === 'object' ? scene : {};
  const items = (Array.isArray(s.items) ? s.items : [])
    .filter(x => x && typeof x === 'object')
    .slice(0, 6)
    .map((x, index) => {
      const mode = x.mode === 'add' || x.mode === 'replace' ? x.mode : 'keep';
      return {
        icon: x.icon,
        mode,
        title: shortText(x.title, '第 ' + (index + 1) + ' 句', 80),
        after: shortText(x.text, '', 220),
        before: mode === 'replace' ? shortText(x.before ?? x.original ?? x.from ?? x.text, '', 220) : ''
      };
    });
  if (!items.length) return '';
  const ctx = context && typeof context === 'object' ? context : {};
  const duration = Math.max(0.2, finite(s.duration, 10));
  const time = clamp(finite(ctx.time, 0), 0, duration);
  const feedback = normalizeFeedback(s, items, duration);
  const weight = clamp(finite(s.weight, 0.7), 0, 1);

  cue(ctx, 0, Math.min(0.5, duration * 0.2), duration);
  feedback.forEach(entry => cue(ctx, entry.at, entry.dur, duration));

  // The first feedback that targets a line owns that line.
  const owner = new Array(items.length).fill(-1);
  feedback.forEach((entry, index) => entry.lines.forEach(line => { if (owner[line] < 0) owner[line] = index; }));
  const arrived = feedback.filter(entry => time >= entry.at).length;
  const latestIndex = arrived ? arrived - 1 : -1;
  const patchingNow = feedback.some(entry => time >= entry.at && time < entry.at + entry.dur);
  let phase = 'original';
  if (arrived > 0) phase = patchingNow ? 'patching' : arrived >= feedback.length ? 'patched' : 'revising';
  if (!feedback.length) phase = 'original';

  const states = [];
  const rows = items.map((item, index) => {
    const fbIndex = owner[index];
    const fb = fbIndex >= 0 ? feedback[fbIndex] : null;
    let state = 'pending';
    let progress = 0;
    if (item.mode === 'keep') state = 'keep';
    else if (fb) {
      if (time < fb.at) state = 'pending';
      else if (time < fb.at + fb.dur) {
        state = 'patching';
        progress = clamp((time - fb.at) / fb.dur, 0, 1);
      } else state = 'patched';
    }
    states.push(state);
    const eased = 1 - (1 - progress) ** 2;
    const opacityNew = state === 'patching' ? round(eased) : 1;
    const opacityOld = state === 'patching' ? round(1 - eased) : 1;
    const link = fbIndex >= 0
      ? (time >= fb.at ? '← 回执 ' + (fbIndex + 1) : '待回执')
      : (item.mode === 'keep' ? '未命中' : '待回执');
    let badge = MODE_LABEL[item.mode];
    if (item.mode !== 'keep' && state === 'patched') badge = item.mode === 'add' ? '已新增' : '已改写';
    let body = '';
    if (item.mode === 'keep') {
      body = '<span class="va-pp-keep">' + esc(item.after) + '</span>';
    } else if (item.mode === 'add') {
      if (state === 'pending') {
        body = '<span class="va-pp-slot">＋ 待补充的约束</span>';
      } else if (state === 'patching') {
        body = '<span class="va-pp-slot" style="opacity:' + round(1 - opacityNew) + '">＋ 待补充的约束</span>' +
          '<span class="va-pp-new va-pp-new-add" style="opacity:' + opacityNew + '"><span class="va-pp-plus">＋</span>' + esc(item.after) + '</span>';
      } else {
        body = '<span class="va-pp-new va-pp-new-add"><span class="va-pp-plus">＋</span>' + esc(item.after) + '</span>';
      }
    } else {
      if (state === 'pending') {
        body = '<span class="va-pp-old">' + esc(item.before) + '</span>';
      } else if (state === 'patching') {
        body = '<span class="va-pp-old va-pp-old-live" style="opacity:' + round(opacityOld) + '">' + esc(item.before) + '</span>' +
          '<span class="va-pp-new va-pp-new-replace" style="opacity:' + opacityNew + '">' + esc(item.after) + '</span>';
      } else {
        body = '<span class="va-pp-new va-pp-new-replace">' + esc(item.after) + '</span>';
      }
    }
    return '<div class="va-pp-row" role="listitem" data-line-index="' + index + '" data-line-mode="' + item.mode +
      '" data-line-state="' + state + '" data-feedback-index="' + fbIndex +
      '" style="' + (state === 'patching' ? 'box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-accent) ' + round(12 + 26 * eased) + '%,var(--va-paper))' : '') + '">' +
      '<div class="va-pp-row-head"><span class="va-pp-num">' + String(index + 1).padStart(2, '0') + '</span>' +
      '<span class="va-pp-title">' + itemIcon(item, {size: 12}) + esc(item.title) + '</span>' +
      '<span class="va-pp-link">' + link + '</span><span class="va-pp-mode">' + badge + '</span></div>' +
      '<div class="va-pp-text">' + body + '</div></div>';
  }).join('');

  const hitCount = owner.filter(index => index >= 0).length;
  const patchedCount = states.filter(state => state === 'patched').length;
  const latest = latestIndex >= 0 ? feedback[latestIndex] : null;
  const earliest = feedback[0] || null;
  const receipt = latest || earliest;
  const hasArrived = Boolean(latest);
  const receiptText = receipt ? receipt.text : '等待失败回执进入…';
  const receiptIndex = latest ? latest.order + 1 : 0;
  const receiptHits = latest ? latest.lines.length : 0;
  const receiptState = latest
    ? (time < latest.at + latest.dur ? 'patching' : 'settled')
    : (feedback.length ? 'waiting' : 'none');
  const phaseTitle = PATCH_TITLE[phase];
  const headMeta = '共 ' + items.length + ' 句 · 命中 <b>' + hitCount + '</b> 句 · 已修订 <b>' + patchedCount + '</b> 句';

  return css +
    '<div class="va-prompt-patch" role="group" aria-label="反馈驱动的指令原位修订" data-prompt-patch-phase="' + phase +
    '" data-prompt-patch-cursor="' + arrived + '" data-prompt-patch-total="' + feedback.length +
    '" data-prompt-patch-hits="' + hitCount + '" data-patched-lines="' + patchedCount + '">' +
    '<div class="va-pp-main">' +
      '<div class="va-pp-head"><span class="va-pp-head-title">指令原文 · 逐句原位修订</span><span class="va-pp-head-meta">' + headMeta + '</span></div>' +
      '<div class="va-pp-list" role="list" data-prompt-count="' + items.length + '">' + rows + '</div>' +
    '</div>' +
    '<aside class="va-pp-side">' +
      '<div class="va-pp-eyebrow">PROMPT PATCH</div>' +
      '<div class="va-pp-phase">' + phaseTitle + '</div>' +
      '<div class="va-pp-receipt" data-arrived="' + (hasArrived ? 'true' : 'false') + '" data-receipt-state="' + receiptState +
        '" data-feedback-index="' + (latestIndex >= 0 ? latestIndex : -1) + '">' +
        '<div class="va-pp-receipt-head"><span class="va-pp-receipt-name">' + extraIcon(receipt) + '失败回执</span><b>' + (hasArrived ? '#' + receiptIndex + ' / ' + feedback.length : '等待中') + '</b></div>' +
        '<p>' + esc(receiptText) + '</p>' +
        '<span class="va-pp-hit">' + (hasArrived ? '本轮命中 ' + receiptHits + ' 句，原位高亮' : '尚未命中任何句子') + '</span>' +
      '</div>' +
      '<div class="va-pp-weight" data-weight-state="unchanged" data-weight="' + round(weight) + '">' +
        '<div class="va-pp-weight-head"><span>权重卡</span><span class="va-pp-lock">未动</span></div>' +
        '<div class="va-pp-weight-val"><b>' + weight.toFixed(2) + '</b><span>全局指令权重</span></div>' +
        '<div class="va-pp-weight-bar"><i style="width:' + round(weight * 100) + '%"></i></div>' +
      '</div>' +
      '<div class="va-pp-note"><b>只改命中的句子：</b>未命中句保持原样，权重始终不动；新增与改写都只在原来的句子位置高亮。</div>' +
    '</aside></div>';
}
