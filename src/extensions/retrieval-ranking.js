import {esc} from '../core/html.js';

/**
 * retrieval-ranking — optional extension strip (rendered below the main ranking).
 *
 * scene.extension.type : 'rrf' | 'fusion' | 'tokens' | 'token-highlight' | 'retrieval-ranking'
 * scene.extension.mode : 'rrf' (default) | 'tokens'
 *
 * RRF (mode 'rrf'):
 *   lists|routes  [{name|label, docs|items|ranks:[string|{id,title}]}]  (first 4 routes)
 *   documents     [{id,title}] optional title overrides
 *   k             rank constant, default 60
 *   weights       per-route weight array, default 1 each
 *   Fallback: scene.items[].ranks (array or {routeName: rank}) + routeNames;
 *             otherwise a labelled sample. Score = Σ weight / (k + rank).
 *
 * Tokens (mode 'tokens'):
 *   tokens|queryTerms|query  string tokens; query string is split on whitespace
 *   documents|docs           [{title,text}] or strings; fallback scene.items
 *   The strip steps the active query token and marks its occurrences in the docs.
 */

const TYPES = new Set(['rrf', 'fusion', 'tokens', 'token-highlight', 'retrieval-ranking']);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const text = value => typeof value === 'string' ? value : finite(value) ? String(value) : '';

function clean(value, fallback, limit) {
  const result = text(value).trim();
  return result ? result.slice(0, limit) : fallback;
}

function fmt(value, digits = 2) {
  if (!finite(value)) return '—';
  if (value !== 0 && Math.abs(value) < 1e-3) return value.toExponential(1);
  return String(Number(value.toFixed(digits)));
}

function sampleRoutes() {
  return [
    {name: '路 A', docs: ['文档甲', '文档乙', '文档丙', '文档丁']},
    {name: '路 B', docs: ['文档丙', '文档甲', '文档丁', '文档乙']}
  ];
}

function docEntry(raw, index) {
  if (typeof raw === 'string' || finite(raw)) {
    const id = clean(raw, `doc-${index}`, 80);
    return {id, title: id};
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = clean(raw.id ?? raw.key ?? raw.title ?? raw.name, `doc-${index}`, 80);
  return {id, title: clean(raw.title ?? raw.name ?? raw.text ?? raw.id, id, 80)};
}

function normalizeRoutes(rawRoutes) {
  const routes = rawRoutes.map((route, routeIndex) => {
    const object = route && typeof route === 'object' && !Array.isArray(route);
    const entries = Array.isArray(route) ? route
      : object ? (Array.isArray(route.docs) ? route.docs : Array.isArray(route.items) ? route.items : Array.isArray(route.ranks) ? route.ranks : [])
      : [];
    const name = clean(object ? route.name ?? route.label : undefined, `路线 ${String.fromCharCode(65 + routeIndex)}`, 24);
    const order = [];
    entries.forEach((raw, index) => {
      const doc = docEntry(raw, index);
      if (doc && !order.some(existing => existing.id === doc.id)) order.push(doc);
    });
    return {name, order};
  }).filter(route => route.order.length).slice(0, 4);
  return routes;
}

function routesFromItems(scene, ext) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const withRanks = items.filter(item => item && typeof item === 'object' && item.ranks != null);
  if (!withRanks.length) return [];
  let names;
  if (Array.isArray(ext.routeNames)) {
    names = ext.routeNames.map(name => clean(name, '', 24)).filter(Boolean);
  } else {
    const first = withRanks[0].ranks;
    names = Array.isArray(first) ? first.map((_, index) => `路线 ${String.fromCharCode(65 + index)}`)
      : first && typeof first === 'object' ? Object.keys(first).slice(0, 4) : [];
  }
  if (!names.length) return [];
  return names.slice(0, 4).map((name, routeIndex) => {
    const order = withRanks.map(item => {
      const rawRank = Array.isArray(item.ranks) ? item.ranks[routeIndex]
        : item.ranks && typeof item.ranks === 'object' ? item.ranks[name] : null;
      const rank = Number(rawRank);
      if (!Number.isFinite(rank)) return null;
      const doc = docEntry({id: item.id ?? item.title ?? item.name, title: item.title ?? item.name ?? item.id}, routeIndex);
      return doc ? {...doc, rank} : null;
    }).filter(Boolean).sort((a, b) => a.rank - b.rank);
    return {name, order: order.map(doc => ({id: doc.id, title: doc.title}))};
  }).filter(route => route.order.length);
}

function sampleDocuments() {
  return [
    {title: '文档 A', text: '查询命中证据后参与排序。'},
    {title: '文档 B', text: '证据不足时排序保持不变。'}
  ];
}

function normalizeDocs(scene, ext) {
  const raw = Array.isArray(ext.documents) ? ext.documents
    : Array.isArray(ext.docs) ? ext.docs
    : Array.isArray(scene.items) ? scene.items : [];
  return raw.map((item, index) => {
    if (typeof item === 'string') return {title: `片段 ${index + 1}`, text: item.slice(0, 260)};
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    return {
      title: clean(item.title ?? item.name ?? item.label, `片段 ${index + 1}`, 48),
      text: (text(item.text ?? item.snippet ?? item.summary ?? item.body).trim() || '—').slice(0, 260)
    };
  }).filter(Boolean).slice(0, 2);
}

function tokenList(scene, ext) {
  let raw = ext.tokens ?? ext.queryTerms ?? ext.terms;
  if (typeof raw === 'string') raw = raw.split(/\s+/);
  if (!Array.isArray(raw) && typeof ext.query === 'string') raw = ext.query.split(/\s+/);
  if (!Array.isArray(raw) && typeof scene.query === 'string') raw = scene.query.split(/\s+/);
  const tokens = [];
  (Array.isArray(raw) ? raw : []).forEach(item => {
    const value = item && typeof item === 'object' ? item.text ?? item.token ?? item.term : item;
    const token = clean(value, '', 32);
    if (token && !tokens.includes(token)) tokens.push(token);
  });
  return tokens.slice(0, 6);
}

function escapeRe(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlight(body, tokens, activeIndex) {
  if (!tokens.length) return esc(body);
  const pattern = new RegExp(tokens.slice().sort((a, b) => b.length - a.length).map(escapeRe).join('|'), 'gi');
  let out = '', last = 0, match;
  while ((match = pattern.exec(body)) !== null) {
    if (!match[0]) { pattern.lastIndex += 1; continue; }
    out += esc(body.slice(last, match.index));
    const tokenIndex = tokens.findIndex(token => token.toLowerCase() === match[0].toLowerCase());
    out += `<mark class="va-ext-rk-hit" data-active="${tokenIndex === activeIndex}" data-token-index="${tokenIndex}">${esc(match[0])}</mark>`;
    last = match.index + match[0].length;
  }
  return out + esc(body.slice(last));
}

function countHits(body, token) {
  const pattern = new RegExp(escapeRe(token), 'gi');
  return (body.match(pattern) || []).length;
}

const css = `<style>
.va-ext-rk{box-sizing:border-box;display:flex;flex-direction:column;flex:none;width:100%;height:120px;max-height:100%;padding:7px 11px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid var(--va-accent);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:10.5px/1.2 system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}
.va-ext-rk *,.va-ext-rk *::before,.va-ext-rk *::after{box-sizing:border-box}
.va-ext-rk .va-ext-rk-head{display:flex;align-items:center;gap:6px;flex:none;height:15px;min-width:0;white-space:nowrap}
.va-ext-rk .va-ext-rk-kicker{flex:none;color:var(--va-accent);font-size:10px;font-weight:750;letter-spacing:.05em;line-height:1.2}
.va-ext-rk .va-ext-rk-formula{flex:none;color:var(--va-ink);font:600 10px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-rk .va-ext-rk-meta{min-width:0;margin-left:auto;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:9.5px;font-weight:600;line-height:1.2}
.va-ext-rk .va-ext-rk-tag{flex:none;padding:2px 4px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:600;line-height:1}
.va-ext-rk .va-ext-rk-table{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;margin-top:3px;overflow:hidden}
.va-ext-rk .va-ext-rk-tr{display:grid;grid-template-columns:18px minmax(0,1.5fr) repeat(var(--va-ext-rk-routes,2),40px) minmax(64px,1fr);align-items:center;gap:4px;min-width:0;padding:0 4px;border:1px solid transparent;border-left:2px solid transparent}
.va-ext-rk .va-ext-rk-th{flex:none;height:13px;color:var(--va-muted);font-size:9px;font-weight:650;border-bottom:1px solid var(--va-rule)}
.va-ext-rk .va-ext-rk-colname{min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:right;white-space:nowrap}
.va-ext-rk .va-ext-rk-colname[data-active=true]{color:var(--va-accent);font-weight:750}
.va-ext-rk .va-ext-rk-colname[data-revealed=false]{color:color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));font-weight:600}
.va-ext-rk .va-ext-rk-tbody{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-height:0;padding-top:2px}
.va-ext-rk .va-ext-rk-row{flex:1 1 0;min-height:0;overflow:hidden;padding:0 4px;border:1px solid transparent;border-left:2px solid var(--va-rule);border-radius:2px}
.va-ext-rk .va-ext-rk-row[data-leader=true]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 36%,var(--va-paper))}
.va-ext-rk .va-ext-rk-rank{color:var(--va-muted);font:700 10px/1 ui-monospace,SFMono-Regular,Consolas,monospace;text-align:center;font-variant-numeric:tabular-nums}
.va-ext-rk .va-ext-rk-th .va-ext-rk-scorehead{text-align:right}
.va-ext-rk .va-ext-rk-row[data-leader=true] .va-ext-rk-rank{color:var(--va-accent)}
.va-ext-rk .va-ext-rk-doc{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-size:11px;font-weight:650}
.va-ext-rk .va-ext-rk-cell{display:flex;justify-content:flex-end;min-width:0}
.va-ext-rk .va-ext-rk-badge{display:inline-block;padding:1px 4px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-ext-rk-tone,var(--va-muted));font:700 9px/1.1 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-ext-rk .va-ext-rk-badge[data-state=active]{border-color:var(--va-ext-rk-tone,var(--va-accent));background:color-mix(in srgb,var(--va-ext-rk-tone,var(--va-soft)) 12%,var(--va-paper));font-weight:800}
.va-ext-rk .va-ext-rk-miss{color:color-mix(in srgb,var(--va-rule) 45%,var(--va-paper));font:700 10px/1 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-rk .va-ext-rk-score{display:flex;align-items:center;gap:4px;min-width:0}
.va-ext-rk .va-ext-rk-scoreslot{display:flex;align-items:center;min-width:0}
.va-ext-rk .va-ext-rk-score b{flex:none;color:var(--va-ink);font:750 10px/1 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-ext-rk .va-ext-rk-bar{display:flex;flex:1 1 auto;height:5px;min-width:8px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper))}
.va-ext-rk .va-ext-rk-seg{flex:none;height:100%;background:var(--va-ext-rk-tone,var(--va-accent))}
.va-ext-rk .va-ext-rk-seg+.va-ext-rk-seg{box-shadow:inset 1px 0 var(--va-paper)}
.va-ext-rk .va-ext-rk-tone-0{--va-ext-rk-tone:var(--va-accent)}
.va-ext-rk .va-ext-rk-tone-1{--va-ext-rk-tone:var(--va-ink)}
.va-ext-rk .va-ext-rk-tone-2{--va-ext-rk-tone:var(--va-secondary)}
.va-ext-rk .va-ext-rk-tone-3{--va-ext-rk-tone:var(--va-muted)}
.va-ext-rk .va-ext-rk-pending{color:var(--va-muted);font-size:9.5px}
.va-ext-rk.va-ext-rk-tokens{display:grid;grid-template-columns:minmax(0,.55fr) minmax(0,1.5fr);gap:10px}
.va-ext-rk .va-ext-rk-pane{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden}
.va-ext-rk .va-ext-rk-tokenlist{display:flex;flex-wrap:wrap;align-content:flex-start;gap:4px;flex:1 1 auto;min-height:0;margin-top:5px;overflow:hidden}
.va-ext-rk .va-ext-rk-progress{display:block;flex:none;height:3px;margin-top:4px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper))}
.va-ext-rk .va-ext-rk-progress i{display:block;height:100%;border-radius:2px;background:var(--va-accent)}
.va-ext-rk .va-ext-rk-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:2px 6px;border:1px solid var(--va-rule);border-radius:99px;background:var(--va-paper);color:var(--va-muted);font-size:10px;font-weight:650;line-height:1.2}
.va-ext-rk .va-ext-rk-chip[data-active=true]{border-color:var(--va-accent);background:var(--va-accent);color:var(--va-paper)}
.va-ext-rk .va-ext-rk-chip-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-ext-rk .va-ext-rk-chip i{flex:none;font:700 9px/1 ui-monospace,SFMono-Regular,Consolas,monospace;font-style:normal;opacity:.8}
.va-ext-rk .va-ext-rk-docs{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-height:0;margin-top:4px;overflow:hidden}
.va-ext-rk .va-ext-rk-doccard{display:flex;flex-direction:column;gap:2px;flex:1 1 0;min-height:0;padding:3px 7px;overflow:hidden;border:1px solid var(--va-rule);border-left:2px solid var(--va-rule);border-radius:3px;background:var(--va-paper)}
.va-ext-rk .va-ext-rk-dochead{display:flex;align-items:baseline;gap:6px;flex:none;min-width:0;white-space:nowrap}
.va-ext-rk .va-ext-rk-dochead b{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-ink);font-size:10.5px;font-weight:750}
.va-ext-rk .va-ext-rk-dochead span{margin-left:auto;flex:none;color:var(--va-muted);font:600 9px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-rk .va-ext-rk-doc-text{display:-webkit-box;margin:0;overflow:hidden;color:var(--va-muted);font-size:10.5px;line-height:1.35;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-ext-rk .va-ext-rk-hit{padding:0 1px;border-radius:2px;background:color-mix(in srgb,var(--va-soft) 60%,var(--va-paper));color:var(--va-muted);font-weight:500}
.va-ext-rk .va-ext-rk-hit[data-active=true]{background:color-mix(in srgb,var(--va-accent) 18%,var(--va-paper));color:var(--va-ink);font-weight:750;box-shadow:inset 0 -1.5px 0 var(--va-accent)}
</style>`;

function renderTokens(scene, ext, context) {
  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  let tokens = tokenList(scene, ext);
  const tokenFallback = tokens.length === 0;
  if (tokenFallback) tokens = ['查询', '证据', '排序'];

  let docs = normalizeDocs(scene, ext);
  const docsFallback = docs.length === 0;
  if (docsFallback) docs = sampleDocuments();
  if (!tokens.length || !docs.length) return '';

  const activeIndex = Math.min(tokens.length - 1, Math.floor(progress * tokens.length));
  const activeToken = tokens[activeIndex];
  const percent = Math.round(progress * 100);
  const hits = docs.reduce((sum, doc) => sum + countHits(doc.text, activeToken), 0);
  const sample = tokenFallback || docsFallback;

  const chips = tokens.map((token, index) => {
    const count = docs.reduce((sum, doc) => sum + countHits(doc.text, token), 0);
    return `<span class="va-ext-rk-chip" data-active="${index === activeIndex}" data-token-index="${index}" title="${esc(token)}">` +
      `<span class="va-ext-rk-chip-t">${esc(token)}</span><i>${count}</i></span>`;
  }).join('');

  const docCards = docs.map((doc, index) => {
    const docHits = countHits(doc.text, activeToken);
    return `<div class="va-ext-rk-doccard" data-doc-index="${index}">` +
      `<div class="va-ext-rk-dochead"><b title="${esc(doc.title)}">${esc(doc.title)}</b><span>${docHits} 命中</span></div>` +
      `<p class="va-ext-rk-doc-text" title="${esc(doc.text)}">${highlight(doc.text, tokens, activeIndex)}</p>` +
      `</div>`;
  }).join('');

  return css +
    `<div class="va-ext-rk va-ext-rk-tokens" role="group" aria-label="逐查询 token 局部高亮" data-ext-type="${esc(ext.type)}" data-ext-active-token="${activeIndex}" data-ext-progress="${percent}">` +
      `<div class="va-ext-rk-pane">` +
        `<div class="va-ext-rk-head"><span class="va-ext-rk-kicker">查询 token 高亮</span>${sample ? '<span class="va-ext-rk-tag">含示例数据</span>' : ''}<span class="va-ext-rk-meta">${activeIndex + 1} / ${tokens.length} · ${percent}%</span></div>` +
        `<div class="va-ext-rk-tokenlist">${chips}</div>` +
        `<span class="va-ext-rk-progress" aria-hidden="true"><i style="width:${(progress * 100).toFixed(1)}%"></i></span>` +
      `</div>` +
      `<div class="va-ext-rk-pane">` +
        `<div class="va-ext-rk-head"><span class="va-ext-rk-kicker">局部命中</span><span class="va-ext-rk-meta">当前 token 命中 ${hits} 次 · ${docs.length} 个片段</span></div>` +
        `<div class="va-ext-rk-docs">${docCards}</div>` +
      `</div>` +
    `</div>`;
}

function renderRrf(scene, ext, context) {
  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  let routes = [];
  if (Array.isArray(ext.lists) || Array.isArray(ext.routes)) {
    routes = normalizeRoutes(Array.isArray(ext.lists) ? ext.lists : ext.routes);
  }
  if (!routes.length) routes = routesFromItems(scene, ext);
  let sample = false;
  if (!routes.length) { routes = normalizeRoutes(sampleRoutes()); sample = true; }
  routes = routes.filter(route => route.order.length).slice(0, 4);
  if (!routes.length) return '';

  let k = 60;
  if (ext.k !== undefined && Number.isFinite(Number(ext.k)) && Number(ext.k) >= 0) k = Number(ext.k);
  const weights = routes.map((_, index) => {
    const value = Array.isArray(ext.weights) ? Number(ext.weights[index]) : 1;
    return Number.isFinite(value) && value >= 0 ? value : 1;
  });
  const weighted = weights.some(weight => weight !== 1);

  const titles = new Map();
  if (Array.isArray(ext.documents)) {
    ext.documents.forEach((doc, index) => {
      const entry = docEntry(doc, index);
      if (entry) titles.set(entry.id, entry.title);
    });
  }

  const fused = new Map();
  let orderIndex = 0;
  routes.forEach((route, routeIndex) => {
    route.order.forEach((doc, position) => {
      const rank = position + 1;
      const contribution = weights[routeIndex] / (k + rank);
      const existing = fused.get(doc.id);
      if (existing) {
        existing.ranks[routeIndex] = rank;
        existing.contributions[routeIndex] = contribution;
        existing.score += contribution;
      } else {
        fused.set(doc.id, {
          id: doc.id,
          title: titles.get(doc.id) || doc.title,
          ranks: routes.map(() => null),
          contributions: routes.map(() => 0),
          score: contribution,
          order: orderIndex++
        });
        fused.get(doc.id).ranks[routeIndex] = rank;
        fused.get(doc.id).contributions[routeIndex] = contribution;
      }
    });
  });

  const ranked = [...fused.values()].sort((a, b) => b.score - a.score || a.order - b.order);
  if (!ranked.length) return '';
  const maxScore = Math.max(...ranked.map(doc => doc.score), 1e-12);
  const leader = ranked[0];
  const total = ranked.length;
  const visible = ranked.slice(0, 4);

  const phaseIndex = Math.min(routes.length, Math.floor(progress * (routes.length + 1)));
  const phaseName = phaseIndex < routes.length ? `route-${phaseIndex}` : 'fuse';
  const routeColumns = routes.length;

  const headerCells = routes.map((route, index) => {
    const revealed = index <= phaseIndex;
    const active = phaseIndex < routes.length && index === phaseIndex;
    return `<span class="va-ext-rk-colname va-ext-rk-tone-${index}" data-active="${active}" data-revealed="${revealed}" title="${esc(route.name)}">${esc(route.name)}</span>`;
  }).join('');

  const rows = visible.map((doc, position) => {
    const routeCells = routes.map((_, index) => {
      const rank = doc.ranks[index];
      const revealed = index <= phaseIndex;
      if (!revealed || rank === null) {
        return `<span class="va-ext-rk-cell va-ext-rk-tone-${index}"><span class="va-ext-rk-miss" aria-label="${revealed ? '未进入该路' : '尚未展示'}">${revealed ? '—' : '·'}</span></span>`;
      }
      const active = phaseIndex < routes.length && index === phaseIndex;
      return `<span class="va-ext-rk-cell va-ext-rk-tone-${index}"><span class="va-ext-rk-badge" data-state="${active ? 'active' : 'revealed'}" title="${esc(`${routes[index].name} 第 ${rank} 名`)}">#${rank}</span></span>`;
    }).join('');
    const fusedReady = phaseIndex >= routes.length;
    const segments = doc.contributions.map((contribution, index) => {
      const share = clamp(contribution / maxScore * 100, 0, 100);
      return share > 0 ? `<i class="va-ext-rk-seg va-ext-rk-tone-${index}" style="width:${share.toFixed(2)}%"></i>` : '';
    }).join('');
    const scoreCell = fusedReady
      ? `<span class="va-ext-rk-score"><b>${doc.score.toFixed(4)}</b><span class="va-ext-rk-bar" aria-hidden="true">${segments}</span></span>`
      : `<span class="va-ext-rk-pending">${phaseIndex < routes.length ? '累加各路名次…' : '待融合'}</span>`;
    const isLeader = fusedReady && position === 0;
    return `<div class="va-ext-rk-tr va-ext-rk-row" data-doc-id="${esc(doc.id)}" data-rank="${position + 1}" data-leader="${isLeader}">` +
      `<span class="va-ext-rk-rank">${fusedReady ? position + 1 : '·'}</span>` +
      `<span class="va-ext-rk-doc" title="${esc(doc.title)}">${esc(doc.title)}</span>` +
      routeCells +
      `<span class="va-ext-rk-scoreslot">${scoreCell}</span>` +
      `</div>`;
  }).join('');

  const formula = weighted ? 'Σ w/(k+rank)' : 'Σ 1/(k+rank)';
  return css +
    `<div class="va-ext-rk" role="group" aria-label="RRF 多路排名融合" data-ext-type="${esc(ext.type)}" data-ext-phase="${phaseName}" data-ext-leader="${esc(leader.id)}" style="--va-ext-rk-routes:${routeColumns}">` +
      `<div class="va-ext-rk-head"><span class="va-ext-rk-kicker">RRF 融合 · k=${fmt(k, 0)}</span><span class="va-ext-rk-formula">${formula}</span>${sample ? '<span class="va-ext-rk-tag">示例数据</span>' : ''}` +
        `<span class="va-ext-rk-meta">${total} 个候选 · ${routeColumns} 路 → ${phaseIndex >= routes.length ? '融合排序' : `第 ${phaseIndex + 1} 路`}</span></div>` +
      `<div class="va-ext-rk-table">` +
        `<div class="va-ext-rk-tr va-ext-rk-th"><span>#</span><span>文档</span>${headerCells}<span class="va-ext-rk-scorehead">融合分</span></div>` +
        `<div class="va-ext-rk-tbody">${rows}</div>` +
      `</div>` +
    `</div>`;
}

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || !TYPES.has(ext.type)) return '';
  const mode = ext.mode === 'tokens' || ext.mode === 'rrf'
    ? ext.mode
    : ext.type === 'tokens' || ext.type === 'token-highlight' ? 'tokens' : 'rrf';
  return mode === 'tokens' ? renderTokens(scene, ext, context) : renderRrf(scene, ext, context);
}
