import {esc} from '../core/html.js';
import {clamp} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// command-files: one request per item. A command is typed in the log, the file
// tree creates/highlights the target, the preview shows the file body, and a
// read or hit appends the observed fact to the context ledger. Pure time.
const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const txt = value => (typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value));
const floor3 = value => Math.floor(value * 1000) / 1000;

function durationOf(scene, context) {
  const raw = num(scene?.duration, NaN);
  if (Number.isFinite(raw) && raw > 0) return Math.max(.1, raw);
  const spec = num(context?.spec?.duration, NaN);
  return Number.isFinite(spec) && spec > 0 ? Math.max(.1, spec) : 10;
}

function cueSpan(context, duration, at, span) {
  if (typeof context?.cue !== 'function') return;
  const start = floor3(clamp(num(at, 0), 0, Math.max(0, duration - .02)));
  const limit = Math.max(.001, duration - start);
  const length = floor3(clamp(num(span, .01), .001, limit));
  context.cue({at: start, duration: Math.max(.001, Math.min(length, limit)), preset: 'none'});
}

function kindOf(item) {
  return item.kind === 'create' || item.kind === 'hit' ? item.kind : 'read';
}

function finalState(kind) {
  return kind === 'create' ? 'created' : kind === 'hit' ? 'hit' : 'read';
}

function tagText(state, kind) {
  if (state === 'active') return kind === 'create' ? '写入中' : kind === 'hit' ? '查找中' : '读取中';
  if (state === 'created') return '新建';
  if (state === 'read') return '已读';
  if (state === 'hit') return '命中';
  return kind === 'create' ? '未创建' : '未读';
}

function buildTree(items) {
  const root = {dirs: new Map(), order: []};
  items.forEach((item, index) => {
    const parts = item.title.replace(/\\/g, '/').split('/').map(part => part.trim()).filter(Boolean);
    if (!parts.length) parts.push('file-' + (index + 1));
    const leaf = parts.pop();
    let node = root;
    parts.forEach(part => {
      if (!node.dirs.has(part)) {
        const child = {dirs: new Map(), order: []};
        node.dirs.set(part, child);
        node.order.push({type: 'dir', name: part, node: child});
      }
      node = node.dirs.get(part);
    });
    let entry = node.order.find(item => item.type === 'file' && item.name === leaf);
    if (!entry) {
      entry = {type: 'file', name: leaf, path: item.title, indexes: []};
      node.order.push(entry);
    }
    entry.indexes.push(index);
  });
  return root;
}

function fileCount(node) {
  let count = 0;
  node.order.forEach(entry => {
    count += entry.type === 'dir' ? fileCount(entry.node) : 1;
  });
  return count;
}

const css = `<style>
.va-command-files{--va-cf-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-cf-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:7px;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 13px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 18%,var(--va-paper));color:var(--va-ink);font-family:var(--va-cf-sans);text-align:left;box-sizing:border-box}
.va-command-files *{box-sizing:border-box}
.va-command-files .va-cf-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;height:16px;min-width:0}
.va-command-files .va-cf-eyebrow{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em}
.va-command-files .va-cf-phase{flex:none;white-space:nowrap;color:var(--va-muted);font-size:10.5px;font-weight:650}
.va-command-files[data-command-files-phase="done"] .va-cf-phase{color:var(--va-accent)}
.va-command-files .va-cf-main{display:grid;grid-template-columns:minmax(0,.84fr) minmax(0,1.2fr) minmax(0,1fr);gap:8px;flex:1 1 auto;min-height:0;min-width:0}
.va-command-files .va-cf-panel{display:flex;flex-direction:column;min-width:0;min-height:0;padding:7px 8px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:5px;background:color-mix(in srgb,var(--va-paper) 78%,var(--va-soft));overflow:hidden}
.va-command-files .va-cf-panel-head{display:flex;flex:none;justify-content:space-between;align-items:baseline;gap:8px;height:15px;margin-bottom:4px;min-width:0;color:var(--va-muted);font-size:9px;font-weight:750;letter-spacing:.05em;white-space:nowrap}
.va-command-files .va-cf-panel-head span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-command-files .va-cf-panel-head span:last-child{flex:none;max-width:58%}
.va-command-files .va-cf-tree{display:flex;flex:1 1 auto;flex-direction:column;gap:2px;min-height:0;min-width:0;overflow:hidden}
.va-command-files .va-cf-root{display:flex;flex:none;align-items:center;gap:4px;height:18px;color:var(--va-ink);font:700 10.5px/1.2 var(--va-cf-mono);white-space:nowrap}
.va-command-files .va-cf-dir{display:flex;flex:none;align-items:center;gap:4px;height:18px;min-width:0;color:var(--va-muted);font:650 10px/1.2 var(--va-cf-mono);white-space:nowrap;overflow:hidden}
.va-command-files .va-cf-dir-mark{flex:none;color:var(--va-accent);font-size:9px;line-height:1}
.va-command-files .va-cf-dir-name{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-command-files .va-cf-file{display:flex;flex:none;align-items:center;gap:4px;height:23px;min-width:0;padding:0 4px 0 5px;border-left:2px solid transparent;border-radius:0 3px 3px 0;background:color-mix(in srgb,var(--va-soft) 32%,var(--va-paper));overflow:hidden}
.va-command-files .va-cf-file[data-file-state="pending"]{opacity:.64}
.va-command-files .va-cf-file[data-file-state="active"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper))}
.va-command-files .va-cf-file[data-file-state="created"]{border-left-color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 8%,var(--va-paper))}
.va-command-files .va-cf-file[data-file-state="read"]{border-left-color:var(--va-accent)}
.va-command-files .va-cf-file[data-file-state="hit"]{border-left-color:var(--va-highlight,var(--va-accent));background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 16%,var(--va-paper))}
.va-command-files .va-cf-file-glyph{display:inline-flex;flex:none;align-items:center}
.va-command-files .va-cf-file-glyph .va-icon{display:block}
.va-command-files .va-cf-file-dot{display:block;width:5px;height:5px;border-radius:1px;background:var(--va-muted)}
.va-command-files .va-cf-file-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font:700 10.5px/1.2 var(--va-cf-mono)}
.va-command-files .va-cf-tag{flex:none;margin-left:auto;padding:1px 4px;border:1px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));border-radius:2px;color:var(--va-muted);font:700 8.5px/1.3 var(--va-cf-sans);white-space:nowrap}
.va-command-files .va-cf-file[data-file-state="active"] .va-cf-tag{border-color:var(--va-accent);color:var(--va-accent)}
.va-command-files .va-cf-file[data-file-state="created"] .va-cf-tag{border-color:var(--va-secondary);color:var(--va-secondary)}
.va-command-files .va-cf-file[data-file-state="read"] .va-cf-tag{border-color:var(--va-accent);color:var(--va-accent)}
.va-command-files .va-cf-file[data-file-state="hit"] .va-cf-tag{border-color:var(--va-highlight,var(--va-accent));color:var(--va-ink);background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 22%,var(--va-paper))}
.va-command-files .va-cf-term{display:flex;flex:1 1 auto;flex-direction:column;justify-content:flex-end;gap:0;min-height:0;min-width:0;overflow:hidden;padding:4px 7px 5px;border-radius:4px;background:color-mix(in srgb,var(--va-soft) 52%,var(--va-paper));font-family:var(--va-cf-mono);font-size:9.5px;line-height:1.38;color:var(--va-ink)}
.va-command-files .va-cf-cmd{display:flex;flex:none;align-items:baseline;gap:5px;min-width:0;white-space:nowrap}
.va-command-files .va-cf-cmd.current{font-weight:700}
.va-command-files .va-cf-prompt{flex:none;color:var(--va-accent);font-weight:750}
.va-command-files .va-cf-cmd-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-command-files .va-cf-caret{display:inline-block;width:5px;height:10px;margin-left:2px;vertical-align:-2px;background:var(--va-accent)}
.va-command-files .va-cf-log{display:flex;flex:none;align-items:baseline;gap:5px;min-width:0;overflow:hidden;white-space:nowrap;color:var(--va-muted);font-size:9px}
.va-command-files .va-cf-log-mark{flex:none;color:var(--va-secondary)}
.va-command-files .va-cf-log[data-log-kind="hit"] .va-cf-log-mark{color:var(--va-highlight,var(--va-accent))}
.va-command-files .va-cf-log-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-command-files .va-cf-ctx{display:flex;flex:none;flex-direction:column;height:78px;min-height:0;margin-top:5px;padding-top:5px;border-top:1px dashed color-mix(in srgb,var(--va-rule) 52%,var(--va-paper))}
.va-command-files .va-cf-ctx-head{display:flex;flex:none;justify-content:space-between;gap:8px;height:13px;min-width:0;color:var(--va-muted);font-size:9px;font-weight:750;letter-spacing:.05em;white-space:nowrap}
.va-command-files .va-cf-ctx-head b{color:var(--va-accent);font-weight:750}
.va-command-files .va-cf-ctx-list{display:flex;flex:1 1 auto;flex-direction:column;justify-content:flex-end;gap:1px;min-height:0;min-width:0;overflow:hidden}
.va-command-files .va-cf-fact{display:flex;flex:none;align-items:baseline;gap:5px;min-width:0;overflow:hidden;white-space:nowrap;font-size:10px;line-height:1.45}
.va-command-files .va-cf-fact-src{flex:none;max-width:46%;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font:650 9px/1.45 var(--va-cf-mono)}
.va-command-files .va-cf-fact-text{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted)}
.va-command-files .va-cf-ctx-empty{padding:2px 0;color:var(--va-muted);font-size:10px;line-height:1.4}
.va-command-files .va-cf-preview{display:flex;flex:1 1 auto;flex-direction:column;min-height:0;min-width:0;overflow:hidden}
.va-command-files .va-cf-preview-head{display:flex;flex:none;align-items:center;gap:5px;min-width:0;margin-bottom:5px;padding-bottom:5px;border-bottom:1px solid color-mix(in srgb,var(--va-rule) 35%,var(--va-paper))}
.va-command-files .va-cf-preview-head .va-icon{flex:none;display:block}
.va-command-files .va-cf-preview-path{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font:700 10.5px/1.25 var(--va-cf-mono)}
.va-command-files .va-cf-badge{flex:none;margin-left:auto;padding:1px 5px;border:1px solid var(--va-secondary);border-radius:2px;color:var(--va-secondary);font:700 9px/1.3 var(--va-cf-sans);white-space:nowrap}
.va-command-files .va-cf-preview[data-preview-kind="create"] .va-cf-badge{border-color:var(--va-accent);color:var(--va-accent)}
.va-command-files .va-cf-preview[data-preview-kind="hit"] .va-cf-badge{border-color:var(--va-highlight,var(--va-accent));color:var(--va-ink);background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 22%,var(--va-paper))}
.va-command-files .va-cf-preview-body{display:flex;flex:1 1 auto;flex-direction:column;gap:2px;min-height:0;min-width:0;overflow:hidden}
.va-command-files .va-cf-line{display:flex;flex:none;align-items:baseline;gap:6px;min-width:0}
.va-command-files .va-cf-ln{flex:none;width:13px;text-align:right;color:var(--va-muted);font:600 8.5px/1.6 var(--va-cf-mono)}
.va-command-files .va-cf-code{min-width:0;overflow-wrap:anywhere;white-space:pre-wrap;color:var(--va-ink);font-size:11px;line-height:1.55}
.va-command-files .va-cf-empty{display:flex;flex:1 1 auto;flex-direction:column;justify-content:center;gap:3px;min-height:0;color:var(--va-muted);font-size:10.5px;line-height:1.4}
.va-command-files .va-cf-empty b{color:var(--va-ink);font-size:11.5px;font-weight:700}
</style>`;

export function render(scene, context) {
  const rawItems = Array.isArray(scene?.items) ? scene.items.slice(0, 6) : [];
  const items = rawItems.map((value, index) => {
    const item = value && typeof value === 'object' ? value : {};
    return {
      ...item,
      title: txt(item.title).trim() || 'file-' + (index + 1),
      text: txt(item.text),
      kind: kindOf(item)
    };
  });
  const count = items.length;
  if (!count) return '';

  const rawCommands = Array.isArray(scene.commands) ? scene.commands : [];
  const commands = items.map((item, index) => {
    const given = rawCommands[index];
    let command = '';
    if (typeof given === 'string') command = given.trim();
    else if (given && typeof given === 'object') command = txt(given.text ?? given.command ?? given.title).trim();
    if (!command) command = (item.kind === 'create' ? 'write ' : 'read ') + item.title;
    return command.replace(/^\$\s+/, '');
  });

  const duration = durationOf(scene, context);
  const time = clamp(num(context?.time, 0), 0, duration);
  const start = duration * .05;
  const span = duration * .9;
  const step = span / count;
  const execAt = .36;
  const revealEnd = .9;
  const startAt = index => start + index * step;
  const finishAt = start + span;
  const done = time >= finishAt;

  for (let index = 0; index < count; index++) cueSpan(context, duration, startAt(index), step);
  cueSpan(context, duration, finishAt, duration - finishAt);

  let active = -1;
  for (let index = 0; index < count; index++) if (time >= startAt(index)) active = index;
  const local = active >= 0 ? clamp((time - startAt(active)) / Math.max(step, 1e-6)) : 0;
  const executed = active >= 0 && (done || local >= execAt - 1e-9);
  const phase = done ? 'done' : active < 0 ? 'waiting' : executed ? 'apply' : 'command';

  const stateOf = index => {
    if (index < 0 || index >= count) return 'pending';
    if (active >= 0 && index === active) return executed ? finalState(items[index].kind) : 'active';
    if (active >= 0 && index < active) return finalState(items[index].kind);
    if (done) return finalState(items[index].kind);
    return 'pending';
  };

  const tree = buildTree(items);
  const renderFileRow = (entry, indent) => {
    let state = 'pending';
    let representative = entry.indexes[0];
    entry.indexes.forEach(index => {
      const next = stateOf(index);
      if (next !== 'pending') {
        state = next;
        representative = index;
      }
    });
    if (active >= 0 && !executed && entry.indexes.includes(active)) {
      state = 'active';
      representative = active;
    }
    const item = items[representative];
    const icon = itemIcon(item, {size: 12}) || '<i class="va-cf-file-dot" aria-hidden="true"></i>';
    return '<div class="va-cf-file" data-file-state="' + state + '" data-file-kind="' + item.kind +
      '" data-file-path="' + esc(item.title) + '" style="padding-left:' + (indent + 4) + 'px" title="' + esc(item.title) + '">' +
      '<span class="va-cf-file-glyph">' + icon + '</span>' +
      '<span class="va-cf-file-name">' + esc(entry.name) + '</span>' +
      '<span class="va-cf-tag">' + tagText(state, item.kind) + '</span></div>';
  };
  const renderTree = (node, depth) => {
    const indent = Math.min(depth, 4) * 11;
    return node.order.map(entry => {
      if (entry.type === 'dir') {
        return '<div class="va-cf-dir" style="padding-left:' + indent + 'px"><span class="va-cf-dir-mark" aria-hidden="true">▾</span><span class="va-cf-dir-name">' +
          esc(entry.name) + '/</span></div>' + renderTree(entry.node, depth + 1);
      }
      return renderFileRow(entry, indent);
    }).join('');
  };
  const treeHtml = '<div class="va-cf-root"><span class="va-cf-dir-mark" aria-hidden="true">▾</span><span>workspace/</span></div>' + renderTree(tree, 1);

  const terminal = [];
  for (let index = 0; index < count; index++) {
    if (time < startAt(index)) break;
    const isActive = index === active;
    const itemLocal = isActive ? local : 1;
    const commandDone = !isActive || done || itemLocal >= execAt - 1e-9;
    const typed = Math.floor(clamp(itemLocal / execAt) * commands[index].length + 1e-9);
    const shownCommand = commandDone ? commands[index] : commands[index].slice(0, typed);
    terminal.push('<div class="va-cf-cmd' + (isActive && !commandDone ? ' current' : '') + '" data-cmd-index="' + index + '">' +
      '<span class="va-cf-prompt" aria-hidden="true">$</span><span class="va-cf-cmd-text">' + esc(shownCommand) +
      (isActive && !commandDone ? '<i class="va-cf-caret" aria-hidden="true"></i>' : '') + '</span></div>');
    if (commandDone) {
      const verb = items[index].kind === 'create' ? '新建' : items[index].kind === 'hit' ? '命中' : '读取';
      const suffix = items[index].kind === 'create' ? ' · 文件入库' : ' → 上下文';
      terminal.push('<div class="va-cf-log" data-log-index="' + index + '" data-log-kind="' + items[index].kind + '">' +
        '<span class="va-cf-log-mark" aria-hidden="true">↳</span><span class="va-cf-log-text">' + esc(verb + ' ' + items[index].title + suffix) + '</span></div>');
    }
  }
  const terminalHtml = terminal.join('');

  const processedTo = done ? count - 1 : active < 0 ? -1 : executed ? active : active - 1;
  const facts = [];
  const readTotal = items.filter(item => item.kind === 'read' || item.kind === 'hit').length;
  for (let index = 0; index <= processedTo && index < count; index++) {
    if (items[index].kind === 'read' || items[index].kind === 'hit') facts.push(index);
  }
  const factsHtml = facts.length
    ? facts.map(index => '<div class="va-cf-fact" data-fact-index="' + index + '" data-fact-kind="' + items[index].kind + '">' +
        '<span class="va-cf-fact-src">' + esc(items[index].title) + '</span>' +
        '<span class="va-cf-fact-text">' + esc(items[index].text || '（仅记录命中，无文本）') + '</span></div>').join('')
    : '<div class="va-cf-ctx-empty">尚无已读到的事实 · 读取或命中后写入</div>';

  let previewIndex = -1;
  if (done) previewIndex = count - 1;
  else if (active >= 0) previewIndex = executed ? active : active - 1;
  const previewItem = previewIndex >= 0 ? items[previewIndex] : null;
  let previewBadge = '—';
  let previewHtml = '<div class="va-cf-empty"><b>等待命令执行</b><span>文件写入或读取后，这里显示内容预览</span></div>';
  if (previewItem) {
    const fullText = previewItem.text;
    let revealed = fullText;
    const revealing = previewIndex === active && !done && previewItem.kind !== 'hit';
    if (revealing) {
      const reveal = clamp((local - execAt) / (revealEnd - execAt));
      revealed = fullText.slice(0, Math.floor(reveal * fullText.length + 1e-9));
      previewBadge = previewItem.kind === 'create' ? '写入中' : '读取中';
    } else {
      previewBadge = previewItem.kind === 'create' ? '新建 · 已写入' : previewItem.kind === 'hit' ? '命中 → 上下文' : '读取 → 上下文';
    }
    if (!fullText) {
      previewHtml = '<div class="va-cf-empty"><b>' + esc(previewItem.title) + '</b><span>（空文件，无内容可预览）</span></div>';
    } else {
      const lines = (revealed || '').split('\n');
      const typing = revealed.length < fullText.length;
      previewHtml = '<div class="va-cf-preview-body">' + lines.map((line, index) =>
        '<div class="va-cf-line"><span class="va-cf-ln">' + (index + 1) + '</span>' +
        '<span class="va-cf-code">' + esc(line) + (typing && index === lines.length - 1 ? '<i class="va-cf-caret" aria-hidden="true"></i>' : '') + '</span></div>'
      ).join('') + '</div>';
    }
  }
  const previewKind = previewItem ? previewItem.kind : 'none';
  const previewState = previewItem ? stateOf(previewIndex) : 'idle';

  const phaseLabel = phase === 'waiting' ? '等待第一个请求'
    : phase === 'command' ? '输入命令 · 第 ' + (active + 1) + ' / ' + count + ' 步'
    : phase === 'apply' ? (items[active].kind === 'create' ? '写回文件 · 第 ' + (active + 1) + ' / ' + count + ' 步'
      : items[active].kind === 'hit' ? '命中文件 · 第 ' + (active + 1) + ' / ' + count + ' 步'
      : '读取文件 · 第 ' + (active + 1) + ' / ' + count + ' 步')
    : '全部完成 · 事实已进入上下文';
  const rootState = active >= 0 ? stateOf(active) : 'idle';

  return css + '<div class="va-command-files" data-command-files-phase="' + phase + '" data-file-state="' + rootState +
    '" data-step="' + active + '" data-file-count="' + fileCount(tree) + '" data-context-count="' + facts.length +
    '" role="group" aria-label="命令、文件树与内容预览联动">' +
    '<div class="va-cf-head"><span class="va-cf-eyebrow">COMMAND → FILE TREE → CONTEXT</span><span class="va-cf-phase">' + esc(phaseLabel) + '</span></div>' +
    '<div class="va-cf-main">' +
    '<section class="va-cf-panel va-cf-tree-panel"><div class="va-cf-panel-head"><span>FILE TREE</span><span>' + fileCount(tree) + ' 个文件</span></div>' +
    '<div class="va-cf-tree">' + treeHtml + '</div></section>' +
    '<section class="va-cf-panel va-cf-mid"><div class="va-cf-panel-head"><span>COMMAND LOG</span><span>' +
    (active >= 0 ? 'STEP ' + (active + 1) + ' / ' + count : 'IDLE') + '</span></div>' +
    '<div class="va-cf-term">' + terminalHtml + '</div>' +
    '<div class="va-cf-ctx"><div class="va-cf-ctx-head"><span>CONTEXT · 已读到的事实</span><span><b>' + facts.length + '</b> / ' + readTotal + '</span></div>' +
    '<div class="va-cf-ctx-list">' + factsHtml + '</div></div></section>' +
    '<section class="va-cf-panel va-cf-preview-panel"><div class="va-cf-panel-head"><span>PREVIEW</span><span>' + esc(previewKind === 'none' ? '—' : previewKind.toUpperCase()) + '</span></div>' +
    '<div class="va-cf-preview" data-preview-kind="' + previewKind + '" data-preview-state="' + previewState + '" data-preview-file="' + esc(previewItem ? previewItem.title : '') + '">' +
    '<div class="va-cf-preview-head">' + (previewItem ? itemIcon(previewItem, {size: 12}) : '') +
    '<span class="va-cf-preview-path" title="' + esc(previewItem ? previewItem.title : '') + '">' + esc(previewItem ? previewItem.title : '未选择文件') + '</span>' +
    '<span class="va-cf-badge">' + esc(previewBadge) + '</span></div>' + previewHtml + '</div></section>' +
    '</div></div>';
}
