import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// index-build: scan 2–5 documents token by token and grow an inverted index
// (term → document × count). An optional append/replace update shows that only
// affected terms change; untouched rows keep their postings.
function letter(index) { return String.fromCharCode(65 + index); }
const unique = values => [...new Set(values)];

function termOrderOf(documents) {
  const order = [];
  for (const doc of documents) for (const token of doc.tokens) if (!order.includes(token)) order.push(token);
  return order;
}

function scanCount(time, at, duration, length) {
  if (time < at) return 0;
  if (time >= at + duration) return length;
  return Math.min(length, Math.floor((time - at) / duration * length + 1e-9));
}

const css = `<style>
.va-index-build{--va-ib-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-ib-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex:none;flex-direction:column;gap:7px;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-ib-sans);text-align:left}
.va-index-build *{box-sizing:border-box}
.va-index-build .va-ib-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}
.va-index-build .va-ib-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em;white-space:nowrap}
.va-index-build .va-ib-stats{color:var(--va-muted);font-size:11px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.va-index-build .va-ib-stats b{color:var(--va-ink);font-weight:750}
.va-index-build .va-ib-body{display:grid;grid-template-columns:minmax(0,.86fr) minmax(0,1.25fr);gap:12px;flex:1 1 auto;min-height:0;min-width:0}
.va-index-build .va-ib-docs,.va-index-build .va-ib-terms{display:flex;flex-direction:column;min-width:0;min-height:0;padding:7px 8px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:5px;background:color-mix(in srgb,var(--va-soft) 24%,var(--va-paper));overflow:hidden}
.va-index-build .va-ib-panel-head{display:flex;flex:none;justify-content:space-between;gap:8px;margin-bottom:5px;color:var(--va-muted);font-size:9.5px;font-weight:750;letter-spacing:.05em;white-space:nowrap}
.va-index-build .va-ib-doclist,.va-index-build .va-ib-term-list{display:flex;flex:1 1 auto;flex-direction:column;gap:4px;min-height:0;overflow:hidden}
.va-index-build .va-ib-doc{display:flex;flex:none;flex-direction:column;gap:3px;min-width:0;padding:4px 6px 5px;border-left:3px solid color-mix(in srgb,var(--va-rule) 50%,var(--va-paper));border-radius:0 3px 3px 0;background:color-mix(in srgb,var(--va-paper) 76%,var(--va-soft))}
.va-index-build .va-ib-doc[data-state="current"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 6%,var(--va-paper))}
.va-index-build .va-ib-doc[data-updated="true"]{border-left-color:var(--va-secondary)}
.va-index-build .va-ib-doc-head{display:flex;align-items:baseline;gap:5px;min-width:0;white-space:nowrap}
.va-index-build .va-ib-doc-letter{flex:none;color:var(--va-accent);font:750 10px/1.2 var(--va-ib-mono)}
.va-index-build .va-ib-doc-title .va-icon{display:inline-block;vertical-align:-2px;margin-right:3px}
.va-index-build .va-ib-doc-title{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-ink);font-size:11.5px;font-weight:700;line-height:1.25}
.va-index-build .va-ib-doc-tag{flex:none;padding:0 4px;border:1px solid var(--va-secondary);border-radius:2px;color:var(--va-secondary);font-size:9px;font-weight:700;line-height:1.35}
.va-index-build .va-ib-tokens{display:flex;flex-wrap:wrap;gap:3px;min-width:0}
.va-index-build .va-ib-token{display:inline-flex;align-items:center;padding:1px 5px;border-radius:3px;background:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper));color:var(--va-muted);font-size:10px;font-weight:600;line-height:1.35;white-space:nowrap;transition:background .15s,color .15s}
.va-index-build .va-ib-token[data-scanned="true"]{background:color-mix(in srgb,var(--va-secondary) 13%,var(--va-paper));color:var(--va-ink)}
.va-index-build .va-ib-token[data-current="true"]{background:var(--va-accent);color:var(--va-paper)}
.va-index-build .va-ib-doc-wait{color:var(--va-muted);font-size:10px;line-height:1.25}
.va-index-build .va-ib-terms-empty{display:flex;align-items:center;justify-content:center;flex:1;color:var(--va-muted);font-size:11px;text-align:center}
.va-index-build .va-ib-term-row{display:grid;grid-template-columns:minmax(46px,auto) minmax(0,1fr);align-items:center;gap:7px;flex:1 1 0;min-height:0;padding:2px 6px;border-left:3px solid transparent;border-radius:0 3px 3px 0;background:color-mix(in srgb,var(--va-paper) 74%,var(--va-soft));overflow:hidden}
.va-index-build .va-ib-term-row[data-affected="true"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-index-build .va-ib-term{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font:700 11.5px/1.3 var(--va-ib-mono)}
.va-index-build .va-ib-term-row[data-affected="true"] .va-ib-term{color:var(--va-accent)}
.va-index-build .va-ib-postings{display:flex;flex-wrap:wrap;align-items:center;gap:3px;min-width:0;overflow:hidden;max-height:20px}
.va-index-build .va-ib-posting{display:inline-flex;align-items:baseline;gap:2px;padding:1px 5px;border-radius:3px;background:color-mix(in srgb,var(--va-secondary) 13%,var(--va-paper));color:var(--va-ink);font:650 10px/1.3 var(--va-ib-mono);white-space:nowrap}
.va-index-build .va-ib-posting b{color:var(--va-secondary);font-weight:750}
.va-index-build .va-ib-posting-empty{color:var(--va-muted);font-size:10px}
.va-index-build .va-ib-term-row[data-affected="true"] .va-ib-posting{background:color-mix(in srgb,var(--va-accent) 13%,var(--va-paper))}
.va-index-build .va-ib-term-row[data-affected="true"] .va-ib-posting b{color:var(--va-accent)}
</style>`;

export function render(scene, context) {
  const docs = Array.isArray(scene.items) ? scene.items : [];
  const count = docs.length;
  if (count < 2) return '';
  const duration = scene.duration;
  const update = scene.update && typeof scene.update === 'object' ? scene.update : null;
  const baseStart = duration * .05;
  const baseEnd = duration * (update ? .58 : .9);
  const step = (baseEnd - baseStart) / count;
  const docDur = step * .88;
  const docAt = index => baseStart + index * step;
  const updateAt = duration * .64;
  const updateDur = duration * .24;
  const cues = docs.map((_, index) => context.cue({at: round(docAt(index)), duration: round(docDur), preset: 'none'}));
  if (update) context.cue({at: round(updateAt), duration: round(updateDur), preset: 'none'});

  const applied = Boolean(update) && context.time >= updateAt;
  const updateScanned = update && applied ? scanCount(context.time, updateAt, updateDur, update.tokens.length) : 0;
  const initialScanned = docs.map((doc, index) => scanCount(context.time, docAt(index), docDur, doc.tokens.length));
  const initialDone = initialScanned.every((n, index) => n >= docs[index].tokens.length);
  const updateDone = !update || (applied && updateScanned >= update.tokens.length);
  const phase = !initialDone ? 'building' : !update ? 'done' : !applied ? 'built' : updateScanned >= update.tokens.length ? 'done' : 'updating';

  // Which documents are shown and how far each has been scanned.
  let shownDocs;
  if (!applied) {
    shownDocs = docs.map((doc, index) => ({...doc, scanned: initialScanned[index], updated: false}));
  } else if (update.mode === 'replace') {
    shownDocs = docs.map((doc, index) => index === update.index
      ? {title: update.title, tokens: update.tokens, scanned: updateScanned, updated: true}
      : {...doc, scanned: doc.tokens.length, updated: false});
  } else {
    shownDocs = docs.map((doc, index) => ({...doc, scanned: doc.tokens.length, updated: false}));
    shownDocs.push({title: update.title, tokens: update.tokens, scanned: updateScanned, updated: true});
  }

  // Build the index from the shown documents, so replace removes old postings.
  const allTerms = termOrderOf(docs).concat(update ? update.tokens : []);
  const terms = unique(allTerms);
  const counts = new Map(terms.map(term => [term, new Map()]));
  shownDocs.forEach((doc, docIndex) => {
    doc.tokens.slice(0, doc.scanned).forEach(token => {
      if (!counts.has(token)) counts.set(token, new Map());
      const map = counts.get(token);
      map.set(docIndex, (map.get(docIndex) || 0) + 1);
    });
  });
  const affected = new Set();
  if (update && applied) {
    if (update.mode === 'replace') docs[update.index].tokens.forEach(token => affected.add(token));
    update.tokens.forEach(token => affected.add(token));
  }
  const rowTerms = terms.filter(term => {
    const map = counts.get(term);
    const has = map && [...map.values()].some(value => value > 0);
    return has || (update && applied && affected.has(term));
  });
  const totalEvents = docs.reduce((sum, doc) => sum + doc.tokens.length, 0) + (update ? update.tokens.length : 0);
  const scannedEvents = shownDocs.reduce((sum, doc) => sum + doc.scanned, 0);

  const docsHtml = shownDocs.map((doc, index) => {
    const tokens = doc.tokens.map((token, tokenIndex) => {
      const scanned = tokenIndex < doc.scanned;
      const current = scanned && tokenIndex === doc.scanned - 1 && ((update && applied && doc.updated && tokenIndex === doc.scanned - 1 && index === (update.mode === 'replace' ? update.index : count)) || (!applied && index < count && context.time >= docAt(index) && context.time < docAt(index) + docDur));
      return '<span class="va-ib-token" data-token="' + esc(token) + '" data-scanned="' + scanned + '" data-current="' + Boolean(current) + '">' + esc(token) + '</span>';
    }).join('');
    const docState = doc.scanned >= doc.tokens.length ? 'done' : doc.scanned > 0 ? 'current' : 'pending';
    return '<div class="va-ib-doc" data-doc-index="' + index + '" data-doc-title="' + esc(doc.title) + '" data-scanned="' + doc.scanned +
      '" data-doc-state="' + docState + '" data-updated="' + Boolean(doc.updated) + '">' +
      '<div class="va-ib-doc-head"><span class="va-ib-doc-letter">' + letter(index) + '</span><span class="va-ib-doc-title">' + itemIcon(doc, {size: 12}) + esc(doc.title) + '</span>' +
      (doc.updated ? '<span class="va-ib-doc-tag">' + (update.mode === 'replace' ? '已替换' : '新增') + '</span>' : '') + '</div>' +
      '<div class="va-ib-tokens">' + tokens + '</div></div>';
  }).join('');

  const termsHtml = rowTerms.length
    ? rowTerms.map((term, rowIndex) => {
        const map = counts.get(term) || new Map();
        const entries = [...map.entries()].filter(([, value]) => value > 0).sort((a, b) => a[0] - b[0]);
        const postings = entries.length
          ? entries.map(([docIndex, value]) => '<span class="va-ib-posting">' + letter(docIndex) + ' <b>×' + value + '</b></span>').join('')
          : '<span class="va-ib-posting-empty">当前无命中</span>';
        const isAffected = affected.has(term);
        return '<div class="va-ib-term-row" data-term-index="' + rowIndex + '" data-term="' + esc(term) + '" data-affected="' + isAffected +
          '" data-postings="' + entries.map(([d, n]) => d + ':' + n).join(',') + '">' +
          '<span class="va-ib-term" title="' + esc(term) + '">' + esc(term) + '</span><span class="va-ib-postings">' + postings + '</span></div>';
      }).join('')
    : '<div class="va-ib-terms-empty">等待扫描第一个词块…</div>';

  const updateText = update ? (applied ? '更新' : '将' + (update.mode === 'replace' ? '替换' : '追加') + '「' + update.title + '」') : '';
  const phaseLabel = phase === 'building' ? '正在扫描文档' : phase === 'built' ? '索引已建立 · ' + updateText : phase === 'updating' ? '增量更新：' + updateText : '索引完成';
  return css + '<div class="va-index-build" data-index-build-phase="' + phase + '" data-docs="' + count +
    '" data-updated="' + applied + '" data-unique-terms="' + rowTerms.length + '" data-scanned-events="' + scannedEvents +
    '" data-total-events="' + totalEvents + '" data-affected-terms="' + esc([...affected].join(',')) + '" role="group" aria-label="倒排索引构建与增量更新">' +
    '<div class="va-ib-head"><span class="va-ib-eyebrow">INVERTED INDEX</span><span class="va-ib-stats"><b>' + phaseLabel + '</b> · 文档 ' + count + (update ? '→' + (update.mode === 'replace' ? count : count + 1) : '') + ' · 词项 ' + rowTerms.length + ' · 已扫描 ' + scannedEvents + '/' + totalEvents + ' 词次</span></div>' +
    '<div class="va-ib-body">' +
    '<div class="va-ib-docs"><div class="va-ib-panel-head"><span>文档与词块</span><span>' + shownDocs.length + ' 篇</span></div><div class="va-ib-doclist">' + docsHtml + '</div></div>' +
    '<div class="va-ib-terms"><div class="va-ib-panel-head"><span>词项 → 文档 × 次数</span><span>' + rowTerms.length + ' 个词项</span></div><div class="va-ib-term-list">' + termsHtml + '</div></div>' +
    '</div></div>';
}
