import {esc} from '../core/html.js';
import {coverTones} from '../themes/editorial.js';
import {itemIcon} from '../visuals/index.js';

// Phase boundaries are fractions of the scene duration.
const SCAN_END = .25;
const MATCH_END = .55;
const FOLD_END = .85;

// One marker tone per dedupe group, so equal keys always share a colour.
const groupTones = [
  coverTones.research[0],
  coverTones.engineering[0],
  coverTones.quality[0],
  coverTones.insight[0],
  'var(--va-ink)',
  `color-mix(in srgb, ${coverTones.research[0]} 55%, var(--va-highlight, var(--va-accent)))`,
  'var(--va-muted)'
];

const css = `
.va-duplicate,.va-duplicate *{box-sizing:border-box}
.va-duplicate{display:grid;gap:7px;min-width:0;color:var(--va-ink);font:12px/1.3 system-ui,sans-serif}
.va-duplicate .va-duplicate-columns{display:grid;grid-template-columns:26px minmax(0,1.65fr) minmax(0,1fr) 58px 52px;align-items:center;gap:10px;height:18px;padding:0 12px 0 15px;border-bottom:1px solid var(--va-rule);color:var(--va-muted);font:600 10.5px/1 system-ui,sans-serif;letter-spacing:.08em}
.va-duplicate .va-duplicate-col-index{font-variant-numeric:tabular-nums}
.va-duplicate .va-duplicate-col-center{text-align:center}
.va-duplicate .va-duplicate-rows{position:relative;min-width:0}
.va-duplicate .va-duplicate-row{position:relative;display:grid;grid-template-columns:26px minmax(0,1.65fr) minmax(0,1fr) 58px 52px;align-items:center;gap:10px;min-width:0;padding:0 12px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid color-mix(in srgb,var(--va-dup-mark,var(--va-rule)) var(--va-dup-bar,0%),var(--va-rule));border-radius:3px;background:color-mix(in srgb,var(--va-dup-tone,var(--va-soft)) var(--va-dup-tint,0%),var(--va-paper))}
.va-duplicate .va-duplicate-index{font:600 calc(var(--va-dup-key-size,12px) - 1px)/1 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--va-muted);font-variant-numeric:tabular-nums}
.va-duplicate .va-duplicate-record{display:grid;gap:1px;align-content:center;min-width:0}
.va-duplicate .va-duplicate-title{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font:750 var(--va-dup-title-size,15px)/1.18 system-ui,sans-serif;letter-spacing:.01em}
.va-duplicate .va-duplicate-text{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font:400 var(--va-dup-text-size,11.5px)/1.2 system-ui,sans-serif}
.va-duplicate .va-duplicate-keycell{display:flex;align-items:center;min-width:0}
.va-duplicate .va-duplicate-key{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:3px 8px;border:1px solid color-mix(in srgb,var(--va-dup-mark,var(--va-rule)) 32%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-dup-tone,var(--va-soft)) 10%,var(--va-paper));color:var(--va-dup-mark,var(--va-ink));font:600 var(--va-dup-key-size,12px)/1.3 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:-.01em}
.va-duplicate .va-duplicate-key-pending{padding:3px 0;border-bottom:1px dashed var(--va-rule);color:var(--va-muted);font:500 var(--va-dup-key-size,12px)/1.3 system-ui,sans-serif;letter-spacing:.04em}
.va-duplicate .va-duplicate-judgement,.va-duplicate .va-duplicate-countcell{display:flex;justify-content:center;min-width:0}
.va-duplicate .va-duplicate-badge{display:inline-block;min-width:40px;padding:3px 6px;border-radius:2px;text-align:center;white-space:nowrap;transform-origin:center;font:700 11px/1.25 system-ui,sans-serif}
.va-duplicate .va-duplicate-badge[data-kind=canonical]{border:1px solid var(--va-dup-mark,var(--va-accent));background:var(--va-dup-mark,var(--va-accent));color:var(--va-paper)}
.va-duplicate .va-duplicate-badge[data-kind=duplicate]{border:1px dashed var(--va-dup-mark,var(--va-accent));background:transparent;color:var(--va-dup-mark,var(--va-accent));font-weight:600}
.va-duplicate .va-duplicate-count{display:inline-block;min-width:32px;padding:3px 7px;border:1px solid color-mix(in srgb,var(--va-dup-mark,var(--va-rule)) 28%,var(--va-paper));border-radius:99px;background:color-mix(in srgb,var(--va-dup-tone,var(--va-soft)) 14%,var(--va-paper));color:var(--va-dup-mark,var(--va-ink));text-align:center;white-space:nowrap;transform-origin:center;font:700 var(--va-dup-key-size,12px)/1.25 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-duplicate .va-duplicate-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;height:32px;min-width:0}
.va-duplicate .va-duplicate-steps{display:flex;align-items:center;gap:2px;flex:0 0 auto;min-width:0;white-space:nowrap}
.va-duplicate .va-duplicate-step{display:inline-flex;align-items:center;gap:5px;padding:5px 7px;border-radius:2px;color:var(--va-muted);font:600 11px/1 system-ui,sans-serif;letter-spacing:.02em}
.va-duplicate .va-duplicate-step::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.35}
.va-duplicate .va-duplicate-step[data-state=active]{background:var(--va-soft);color:var(--va-ink);box-shadow:inset 0 -2px 0 var(--va-accent)}
.va-duplicate .va-duplicate-step[data-state=active]::before{background:var(--va-accent);opacity:1}
.va-duplicate .va-duplicate-step[data-state=done]{color:var(--va-secondary)}
.va-duplicate .va-duplicate-step[data-state=done]::before{opacity:.8}
.va-duplicate .va-duplicate-arrow{flex:none;color:var(--va-rule);font:700 11px/1 system-ui,sans-serif;font-style:normal}
.va-duplicate .va-duplicate-summary{flex:0 1 auto;margin-left:auto;display:flex;align-items:center;justify-content:flex-end;gap:5px;min-width:0;height:32px;padding:0 10px;overflow:hidden;border-left:3px solid var(--va-rule);color:var(--va-muted);white-space:nowrap;font:500 12px/1.2 system-ui,sans-serif}
.va-duplicate .va-duplicate-summary[data-state=final]{border-left-color:var(--va-accent);border-radius:0 3px 3px 0;background:var(--va-soft);color:var(--va-ink);font-weight:650}
.va-duplicate .va-duplicate-summary[data-state=final]>span{flex:none}
.va-duplicate .va-duplicate-summary b{margin:0 1px;color:var(--va-accent);font:800 15px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums}
.va-duplicate .va-duplicate-fold-count{margin-left:3px;padding:5px 9px;border-radius:2px;background:var(--va-highlight,var(--va-soft));color:var(--va-ink);font-weight:700}
.va-duplicate .va-duplicate-summary[data-state=final] .va-duplicate-fold-count b{color:var(--va-ink)}
`;

const clamp = value => Math.max(0, Math.min(1, value));
const EPS = 1e-9;
const easeOut = value => 1 - (1 - clamp(value)) ** 3;
const smooth = value => {
  const x = clamp(value);
  return x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
};

export function render(scene, context) {
  const time = context.time;
  const duration = scene.duration;
  const sourceItems = Array.isArray(scene.items) ? scene.items : [];
  const items = sourceItems.map(item => item && typeof item === 'object' ? item : {});
  const total = items.length;
  const foldLabel = typeof scene.foldLabel === 'string' && scene.foldLabel.trim() ? scene.foldLabel : '折叠重复项';
  const unit = typeof scene.unit === 'string' && scene.unit.trim() ? scene.unit : '条';
  const unitText = esc(unit);

  const scanEnd = duration * SCAN_END;
  const matchStart = scanEnd;
  const foldStart = duration * MATCH_END;
  const summaryAt = duration * FOLD_END;
  const matchSpan = foldStart - matchStart;
  const foldSpan = summaryAt - foldStart;

  // Four phase cues: scan, match, fold and the final summary hold.
  context.cue({at: 0, duration: scanEnd, preset: 'none'});
  context.cue({at: matchStart, duration: matchSpan, preset: 'none'});
  context.cue({at: foldStart, duration: foldSpan, preset: 'none'});
  context.cue({at: summaryAt, duration: Math.max(.05, duration - summaryAt), preset: 'none'});

  // A value's first occurrence is its canonical record; later ones are duplicates.
  const groupMap = new Map();
  items.forEach((item, index) => {
    const key = item.value === undefined || item.value === null ? '' : String(item.value);
    if (!groupMap.has(key)) groupMap.set(key, {key, members: []});
    groupMap.get(key).members.push(index);
  });
  const groups = [...groupMap.values()];
  groups.forEach((group, groupIndex) => {
    group.groupIndex = groupIndex;
    group.count = group.members.length;
  });
  const unique = groups.length;
  const duplicates = total - unique;
  const canonical = new Set(groups.map(group => group.members[0]));
  const groupOf = new Map(groups.map(group => [group.key, group]));

  const phase = time + EPS >= foldStart ? 'folded' : time + EPS >= matchStart ? 'match' : 'scan';
  const finished = time + EPS >= summaryAt;

  // Scan: rows reveal one by one, the last one finishing exactly at 25%.
  const revealSpan = scanEnd * .64;
  const revealDur = Math.max(.05, scanEnd * .32);
  const revealAt = index => scanEnd * .04 + (total > 1 ? index / (total - 1) : 0) * revealSpan;
  // Match: keys appear first, then each group's same-colour marker and badges.
  const keyDur = Math.max(.05, matchSpan * .12);
  const keyAt = index => matchStart + matchSpan * (.02 + (total > 1 ? index / (total - 1) : 0) * .26);
  const markDur = Math.max(.05, matchSpan * .14);
  const markAt = groupIndex => matchStart + matchSpan * (.30 + (unique > 1 ? groupIndex / (unique - 1) : 0) * .16);
  // Fold: non-canonical rows collapse in input order inside 55%–85%.
  const foldDur = Math.max(.05, foldSpan * .32);
  const duplicateRows = items.map((_, index) => index).filter(index => !canonical.has(index));
  const foldAt = rank => foldStart + (duplicateRows.length > 1 ? rank / (duplicateRows.length - 1) : 0) * foldSpan * .55;
  const foldRank = new Map(duplicateRows.map((row, rank) => [row, rank]));

  const hasText = items.some(item => typeof item.text === 'string' && item.text !== '');
  const rowHeights = hasText ? {3: 60, 4: 52, 5: 45, 6: 37, 7: 32} : {3: 46, 4: 42, 5: 38, 6: 34, 7: 30};
  const rowHeight = rowHeights[total] ?? (hasText ? 39 : 33);
  const rowGap = total >= 7 ? 4 : total === 6 ? 5 : 6;
  const titleSize = total <= 4 ? 16 : total === 5 ? 15 : total === 6 ? 14 : 13;
  const textSize = total <= 5 ? 12 : total === 6 ? 11.5 : 10.5;
  const keySize = total <= 4 ? 12.5 : total === 5 ? 12 : total === 6 ? 11.5 : 10.5;

  const rows = items.map((item, index) => {
    const key = item.value === undefined || item.value === null ? '' : String(item.value);
    const title = item.title === undefined || item.title === null ? '' : String(item.title);
    const text = typeof item.text === 'string' ? item.text : '';
    const group = groupOf.get(key);
    const isCanonical = canonical.has(index);
    const tone = groupTones[group.groupIndex % groupTones.length];

    const revealed = time >= revealAt(index);
    const revealP = easeOut((time - revealAt(index)) / revealDur);
    const keyed = time >= keyAt(index);
    const keyP = easeOut((time - keyAt(index)) / keyDur);
    const marked = time >= markAt(group.groupIndex);
    const markP = easeOut((time - markAt(group.groupIndex)) / markDur);

    const rank = foldRank.get(index);
    const folding = rank !== undefined;
    const foldP = folding ? smooth((time - foldAt(rank)) / foldDur) : 0;
    const folded = folding && foldP >= 1;

    const style = [
      `--va-dup-tone:${tone}`,
      `--va-dup-mark:color-mix(in srgb,${tone} 68%,var(--va-ink))`,
      `--va-dup-tint:${(markP * 9).toFixed(1)}%`,
      `--va-dup-bar:${(markP * 100).toFixed(0)}%`,
      `height:${Math.max(0, rowHeight * (1 - foldP)).toFixed(2)}px`,
      `margin-bottom:${(index < total - 1 ? rowGap * (1 - foldP) : 0).toFixed(2)}px`,
      `opacity:${(revealP * (1 - foldP)).toFixed(3)}`,
      `transform:translate(${(-12 * foldP).toFixed(2)}px,${(6 * (1 - revealP)).toFixed(2)}px)`,
      folded ? 'display:none' : ''
    ].filter(Boolean).join(';');

    const body = revealed ? [
      `<span class="va-duplicate-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>`,
      `<span class="va-duplicate-record"><strong class="va-duplicate-title" title="${esc(title)}">${itemIcon(item,{size:14})}${esc(title)}</strong>${text ? `<small class="va-duplicate-text" title="${esc(text)}">${esc(text)}</small>` : ''}</span>`,
      `<span class="va-duplicate-keycell">${keyed
        ? `<code class="va-duplicate-key" title="${esc(key)}" style="opacity:${keyP.toFixed(3)};transform:translateX(${((1 - keyP) * 6).toFixed(2)}px)">${esc(key || '∅')}</code>`
        : '<span class="va-duplicate-key-pending">待比对</span>'}</span>`,
      `<span class="va-duplicate-judgement">${marked
        ? `<b class="va-duplicate-badge" data-kind="${isCanonical ? 'canonical' : 'duplicate'}" style="opacity:${markP.toFixed(3)};transform:scale(${(.86 + .14 * markP).toFixed(3)})">${isCanonical ? '代表' : '重复'}</b>`
        : ''}</span>`,
      `<span class="va-duplicate-countcell">${marked
        ? `<b class="va-duplicate-count" title="同组共 ${group.count} ${unitText}" aria-label="同组 ${group.count} ${unitText}" style="opacity:${markP.toFixed(3)};transform:scale(${(.9 + .1 * markP).toFixed(3)})">×${group.count}</b>`
        : ''}</span>`
    ].join('') : '';

    const foldState = folding ? (folded ? 'done' : foldP > 0 ? 'folding' : 'pending') : 'kept';
    return `<div class="va-duplicate-row" role="listitem" data-row-index="${index}" data-key="${esc(key)}" data-group-count="${group.count}" data-group-index="${group.groupIndex}" data-canonical="${isCanonical}" data-revealed="${revealed}" data-key-revealed="${keyed}" data-fold="${foldState}"${folded ? ' aria-hidden="true"' : ''} style="${style}">${body}</div>`;
  }).join('');

  const stepStates = phase === 'scan' ? ['active', 'todo', 'todo']
    : phase === 'match' ? ['done', 'active', 'todo']
      : finished ? ['done', 'done', 'done'] : ['done', 'done', 'active'];
  const stepLabels = ['逐行扫描', '匹配去重键', foldLabel];
  const steps = stepLabels.map((label, index) =>
    `<span class="va-duplicate-step" data-step="${index}" data-state="${stepStates[index]}"${stepStates[index] === 'active' ? ' aria-current="step"' : ''}>${esc(label)}</span>`
  ).join('<i class="va-duplicate-arrow" aria-hidden="true">→</i>');

  const hint = phase === 'scan' ? '逐条读取，尚未比对'
    : phase === 'match' ? '相同键值归为一组，保留首次出现'
      : '同组只保留首条，其余折叠';
  const summary = finished
    ? `<div class="va-duplicate-summary" data-state="final" aria-label="原 ${total} ${unitText}，唯一 ${unique} ${unitText}，折叠 ${duplicates} ${unitText}"><span>原 <b>${total}</b> ${unitText}</span><i class="va-duplicate-arrow" aria-hidden="true">→</i><span>唯一 <b>${unique}</b> ${unitText}</span><span class="va-duplicate-fold-count">折叠 <b>${duplicates}</b> ${unitText}</span></div>`
    : `<div class="va-duplicate-summary" data-state="hint">${esc(hint)}</div>`;

  return `<style>${css}</style><div class="va-duplicate" data-component="duplicate-fold" data-phase="${phase}" data-before="${total}" data-after="${unique}" data-duplicates="${duplicates}" data-count="${total}" style="--va-dup-title-size:${titleSize}px;--va-dup-text-size:${textSize}px;--va-dup-key-size:${keySize}px">` +
    '<div class="va-duplicate-columns" aria-hidden="true"><span class="va-duplicate-col-index">#</span><span>记录</span><span>去重键</span><span class="va-duplicate-col-center">判定</span><span class="va-duplicate-col-center">组计数</span></div>' +
    `<div class="va-duplicate-rows" role="list" aria-label="按输入顺序排列的记录">${rows}</div>` +
    `<div class="va-duplicate-footer"><div class="va-duplicate-steps" aria-label="阶段">${steps}</div>${summary}</div>` +
    '</div>';
}
