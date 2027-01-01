import {esc} from '../core/html.js';

// panel-replay — optional evidence strip rendered below the original component.
// Supported scene.extension.type: "panel-replay", "panel-replay-interface",
//   "panel-replay-recheck", "panel-replay-artifacts".
//   scene.extension.mode may name "interface" or "artifacts"/"recheck".
// Supported fields:
//   interface:
//     panels|variants|versions: [{label?, code|text|lines?, status?: bad|good|
//       neutral, note?}] — two versions side by side (default: bad/good labels).
//       bad|good shorthand, badLabel/goodLabel, badCode/goodCode.
//     results|output|stream|logs: (string|{text, status?})[] — compressed rolling
//       result stream; only the newest `maxVisible` (default 2) lines are shown.
//   artifacts:
//     artifacts|items: [{label?, revisions|versions|drafts?: string[],
//       revision|version?: string, checks?: string[], offset?: number}]
//     Each artifact swaps its own revision and rechecks independently; current
//       revision and recheck/passed state derive from context.time plus offset.
//   title, maxVisible.
// No randomness, timers or DOM reads; all text is escaped with esc().
const TYPES = new Set(['panel-replay', 'panel-replay-interface', 'panel-replay-recheck', 'panel-replay-artifacts']);
const list = value => Array.isArray(value) ? value : [];

function finite(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
const numberOr = (value, fallback) => { const n = finite(value); return n === null ? fallback : n; };
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const clamp01 = value => clamp(value, 0, 1);
const textLabel = (value, fallback) => typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;

function resolveMode(ext) {
  const type = String(ext.type || '').toLowerCase();
  const mode = String(ext.mode || '').toLowerCase();
  if (mode === 'artifacts' || mode === 'artifact' || mode === 'recheck' || mode === 'parallel' || mode === 'replay') return 'artifacts';
  if (mode === 'interface' || mode === 'api' || mode === 'panels' || mode === 'tools') return 'interface';
  if (type === 'panel-replay-recheck' || type === 'panel-replay-artifacts') return 'artifacts';
  if (type === 'panel-replay-interface') return 'interface';
  if (ext.artifacts || ext.revisions) return 'artifacts';
  return 'interface';
}

function readPanels(ext) {
  let raw = list(ext.panels);
  if (!raw.length) raw = list(ext.variants);
  if (!raw.length) raw = list(ext.versions);
  if (!raw.length && (ext.bad || ext.good)) raw = [ext.bad, ext.good].filter(Boolean);
  if (!raw.length) {
    raw = [
      {label: textLabel(ext.badLabel, '坏接口'), status: 'bad', code: ext.badCode ?? ''},
      {label: textLabel(ext.goodLabel, '好接口'), status: 'good', code: ext.goodCode ?? ''}
    ];
  }
  return raw.slice(0, 2).map((entry, index) => {
    if (typeof entry === 'string') {
      return {label: index === 0 ? '坏接口' : '好接口', status: index === 0 ? 'bad' : 'good', lines: entry.split(/\r?\n/)};
    }
    const item = entry && typeof entry === 'object' ? entry : {};
    const code = item.code ?? item.snippet ?? item.text ?? item.interface ?? item.lines ?? '';
    const lines = Array.isArray(code) ? code.map(value => String(value)) : String(code).split(/\r?\n/);
    const statusRaw = String(item.status ?? item.tone ?? (index === 0 ? 'bad' : 'good')).toLowerCase();
    const status = /bad|fail|error|broken|坏|失败/.test(statusRaw) ? 'bad'
      : /good|ok|pass|fine|好|通过/.test(statusRaw) ? 'good' : 'neutral';
    const note = textLabel(item.note ?? item.detail ?? item.summary, '');
    if (!lines.some(line => line.trim()) && note) lines.splice(0, 1, note);
    return {
      label: textLabel(item.label ?? item.title ?? item.name, index === 0 ? '坏接口' : '好接口'),
      status,
      lines: lines.slice(0, 3).map(line => line.slice(0, 160)),
      note
    };
  });
}

function readResults(ext) {
  let raw = list(ext.results);
  if (!raw.length) raw = list(ext.output);
  if (!raw.length) raw = list(ext.stream);
  if (!raw.length) raw = list(ext.logs);
  if (!raw.length) raw = list(ext.events);
  return raw.slice(0, 60).map(entry => {
    if (entry && typeof entry === 'object') {
      return {
        text: String(entry.text ?? entry.line ?? entry.message ?? entry.label ?? '').slice(0, 160),
        status: String(entry.status ?? entry.tone ?? 'neutral').toLowerCase()
      };
    }
    return {text: String(entry ?? '').slice(0, 160), status: 'neutral'};
  }).filter(entry => entry.text !== '');
}

function readArtifacts(ext, scene) {
  let raw = list(ext.artifacts);
  if (!raw.length) raw = list(ext.items);
  if (!raw.length) raw = list(ext.panels);
  if (!raw.length) raw = list(ext.variants);
  if (!raw.length) raw = list(scene.items);
  return raw.slice(0, 6).map((entry, index) => {
    if (typeof entry === 'string' || typeof entry === 'number') {
      return {label: String(entry), revisions: ['v1'], checks: [], offset: index * .12};
    }
    const item = entry && typeof entry === 'object' ? entry : {};
    let revisions = list(item.revisions ?? item.versions ?? item.drafts ?? item.rounds);
    if (!revisions.length) {
      const current = item.revision ?? item.version ?? item.draft ?? item.rev;
      revisions = current === undefined || current === null ? [] : [current];
    }
    revisions = revisions.map(value => {
      if (value && typeof value === 'object') return String(value.label ?? value.id ?? value.version ?? value.name ?? '');
      return String(value ?? '');
    }).filter(Boolean).slice(0, 8);
    if (!revisions.length) revisions = ['v1'];
    const checks = list(item.checks ?? item.recheck ?? item.rechecks ?? item.steps).map(value => {
      if (value && typeof value === 'object') return String(value.label ?? value.name ?? value.id ?? '');
      return String(value ?? '');
    }).filter(Boolean).slice(0, 8);
    return {
      label: textLabel(item.label ?? item.title ?? item.name ?? item.id, '产物 ' + (index + 1)),
      revisions,
      checks,
      offset: finite(item.offset ?? item.stagger) ?? index * .12
    };
  });
}

function artifactState(artifact, p) {
  const revisions = artifact.revisions.length ? artifact.revisions : ['v1'];
  const count = revisions.length;
  const raw = p * count + artifact.offset;
  const capped = raw >= count;
  const revisionIndex = Math.min(count - 1, Math.max(0, Math.floor(raw)));
  const local = capped ? 1 : clamp01(raw - revisionIndex);
  const state = local < .55 ? 'recheck' : 'passed';
  let check = '';
  if (state === 'recheck' && artifact.checks.length) {
    const checkIndex = Math.min(artifact.checks.length - 1, Math.floor(local / .55 * artifact.checks.length));
    check = artifact.checks[Math.max(0, checkIndex)];
  }
  return {revisions, count, revisionIndex, local, state, check};
}

const css = `<style>
.va-ext-panel,.va-ext-panel *{box-sizing:border-box}
.va-ext-panel{--va-ext-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-ext-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;position:relative;display:flex;flex-direction:column;gap:4px;width:100%;height:120px;max-height:100%;min-height:0;padding:6px 12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 58%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-ink);font-family:var(--va-ext-sans);font-size:11px;line-height:1.25}
.va-ext-panel-head{display:flex;align-items:center;gap:8px;flex:none;min-width:0;height:16px;white-space:nowrap}
.va-ext-panel-title{flex:none;max-width:36%;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font-weight:750;letter-spacing:.03em}
.va-ext-panel-state{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:1px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 70%,var(--va-paper));border-radius:99px;color:var(--va-muted);font-weight:650}
.va-ext-panel-readout{margin-left:auto;flex:none;color:var(--va-ink);font-family:var(--va-ext-mono);font-variant-numeric:tabular-nums;font-weight:650}
.va-ext-panel-panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;flex:1 1 auto;min-height:0;min-width:0}
.va-ext-panel-card{display:flex;flex-direction:column;gap:1px;min-width:0;min-height:0;padding:3px 8px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));border-left:3px solid var(--va-rule);border-radius:3px;background:var(--va-paper)}
.va-ext-panel-card[data-ext-status="bad"]{border-left-color:var(--va-accent)}
.va-ext-panel-card[data-ext-status="good"]{border-left-color:var(--va-secondary)}
.va-ext-panel-card-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:none;min-width:0;height:13px;white-space:nowrap}
.va-ext-panel-card-head b{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:10.5px;font-weight:700}
.va-ext-panel-status{flex:none;padding:0 4px;border:1px solid color-mix(in srgb,var(--va-rule) 65%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-style:normal;font-size:8.5px;font-weight:700;line-height:1.4}
.va-ext-panel-card[data-ext-status="bad"] .va-ext-panel-status{border-color:var(--va-accent);color:var(--va-accent)}
.va-ext-panel-card[data-ext-status="good"] .va-ext-panel-status{border-color:var(--va-secondary);color:var(--va-secondary)}
.va-ext-panel-code{display:flex;flex:1 1 auto;flex-direction:column;justify-content:center;gap:1px;min-height:0;overflow:hidden}
.va-ext-panel-code span{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-family:var(--va-ext-mono);font-size:9.5px;line-height:1.3}
.va-ext-panel-code span[data-ext-revealed="false"]{opacity:.2}
.va-ext-panel-card[data-ext-status="neutral"] .va-ext-panel-code span{color:var(--va-muted)}
.va-ext-panel-ticker{display:flex;align-items:center;gap:6px;flex:none;height:25px;min-width:0;padding:0 7px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));border-left:3px solid var(--va-accent);border-radius:3px;background:var(--va-paper);font-family:var(--va-ext-mono);font-size:10px}
.va-ext-panel-ticker-label{flex:none;color:var(--va-accent);font-family:var(--va-ext-sans);font-size:9px;font-weight:750;letter-spacing:.05em}
.va-ext-panel-ticker-window{display:flex;flex:1 1 auto;flex-direction:column;justify-content:center;min-width:0;overflow:hidden;line-height:1.1}
.va-ext-panel-ticker-window span{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted)}
.va-ext-panel-ticker-window span[data-ext-latest="true"]{color:var(--va-ink);font-weight:700}
.va-ext-panel-ticker-count{flex:none;color:var(--va-muted);font-variant-numeric:tabular-nums}
.va-ext-panel-artifacts{display:grid;grid-template-columns:repeat(var(--va-ext-cards,2),minmax(0,1fr));gap:8px;flex:1 1 auto;min-height:0;min-width:0}
.va-ext-panel-artifact{display:flex;flex-direction:column;gap:3px;min-width:0;min-height:0;padding:5px 8px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));border-top:3px solid var(--va-rule);border-radius:3px;background:var(--va-paper)}
.va-ext-panel-artifact[data-ext-state="recheck"]{border-top-color:var(--va-accent)}
.va-ext-panel-artifact[data-ext-state="passed"]{border-top-color:var(--va-secondary)}
.va-ext-panel-artifact-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:none;min-width:0;height:14px;white-space:nowrap}
.va-ext-panel-artifact-head b{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:10.5px;font-weight:700}
.va-ext-panel-artifact[data-ext-state="recheck"] .va-ext-panel-status{border-color:var(--va-accent);color:var(--va-accent)}
.va-ext-panel-artifact[data-ext-state="passed"] .va-ext-panel-status{border-color:var(--va-secondary);color:var(--va-secondary)}
.va-ext-panel-revs{display:flex;align-items:center;gap:3px;flex:none;min-width:0;height:13px;overflow:hidden}
.va-ext-panel-revs span{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 4px;border:1px solid color-mix(in srgb,var(--va-rule) 60%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-family:var(--va-ext-mono);font-size:8.5px;font-weight:600;line-height:1.35}
.va-ext-panel-revs span[data-ext-current="true"]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper))}
.va-ext-panel-progress{flex:none;height:3px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 26%,var(--va-paper))}
.va-ext-panel-progress i{display:block;height:100%;border-radius:2px;background:var(--va-accent)}
.va-ext-panel-artifact[data-ext-state="passed"] .va-ext-panel-progress i{background:var(--va-secondary)}
.va-ext-panel-artifact-note{flex:1 1 auto;min-height:0;overflow:hidden;color:var(--va-muted);font-size:9px;line-height:1.3;text-overflow:ellipsis;white-space:nowrap}
.va-ext-panel-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none;min-width:0;height:13px;overflow:hidden;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-panel-foot b{color:var(--va-ink);font-weight:700}
.va-ext-panel-clock{position:absolute;left:0;bottom:0;display:block;height:2px;background:var(--va-accent);opacity:.8}
</style>`;

function open(scene, ext, mode, p, extra = '') {
  return '<div class="va-ext va-ext-panel" data-ext-module="panel-replay" data-ext-type="' + esc(String(ext.type)) +
    '" data-ext-mode="' + mode + '" data-ext-phase="' + (p >= 1 ? 'settled' : 'running') +
    '" data-ext-progress="' + p.toFixed(4) + '"' + extra +
    ' style="--va-ext-p=' + (p * 100).toFixed(2) + '%">' + css;
}

function head(ext, title, state, readout) {
  return '<div class="va-ext-panel-head"><b class="va-ext-panel-title">' + esc(textLabel(ext.title, title)) + '</b>' +
    '<span class="va-ext-panel-state">' + esc(state) + '</span>' +
    '<span class="va-ext-panel-readout">' + esc(readout) + '</span></div>';
}

function renderInterface(ext, scene, p) {
  const panels = readPanels(ext);
  const results = readResults(ext);
  const maxVisible = clamp(Math.round(numberOr(ext.maxVisible, 2)), 1, 2);
  const revealed = results.length ? (p >= 1 ? results.length : Math.min(results.length, Math.floor(p * results.length))) : 0;
  const offset = Math.max(0, revealed - maxVisible);
  const visible = results.slice(offset, revealed);
  const cards = panels.map((panel, index) => {
    const lines = panel.lines;
    const visibleLines = lines.length ? (p >= 1 ? lines.length : Math.min(lines.length, Math.floor(p * lines.length) + 1)) : 0;
    const statusText = panel.status === 'bad' ? '失败' : panel.status === 'good' ? '正常' : '对照';
    const shown = lines.slice(0, 2);
    const lineHtml = shown.length
      ? shown.map((line, lineIndex) =>
        '<span data-ext-revealed="' + (lineIndex < visibleLines ? 'true' : 'false') + '">' +
        esc(line.trim() ? line : '—') + '</span>'
      ).join('')
      : '<span data-ext-revealed="true">' + esc(panel.note || '未提供接口片段') + '</span>';
    return '<div class="va-ext-panel-card" data-ext-panel="' + index + '" data-ext-status="' + panel.status +
      '" data-ext-visible-lines="' + visibleLines + '">' +
      '<div class="va-ext-panel-card-head"><b>' + esc(panel.label) + '</b>' +
      '<em class="va-ext-panel-status">' + statusText + '</em></div>' +
      '<div class="va-ext-panel-code">' + lineHtml + '</div></div>';
  }).join('');
  const tickerWindow = visible.length
    ? visible.map((entry, index) => {
      const globalIndex = offset + index;
      return '<span data-ext-result-index="' + globalIndex + '" data-ext-status="' + esc(entry.status) +
        '" data-ext-latest="' + (globalIndex === revealed - 1 ? 'true' : 'false') + '">' + esc(entry.text) + '</span>';
    }).join('')
    : '<span class="va-ext-panel-ticker-empty">' + (results.length ? '…' : '无结果流') + '</span>';
  const ticker = results.length
    ? '<div class="va-ext-panel-ticker" data-ext-kind="result-ticker"><span class="va-ext-panel-ticker-label">结果</span>' +
      '<div class="va-ext-panel-ticker-window">' + tickerWindow + '</div>' +
      '<span class="va-ext-panel-ticker-count">' + revealed + '/' + results.length + '</span></div>'
    : '';
  const state = panels.map(panel => panel.label).join(' / ');
  return open(scene, ext, 'interface', p,
    ' data-ext-results-revealed="' + revealed + '" data-ext-results-total="' + results.length + '"' +
    ' data-ext-window="' + offset + '" data-ext-active="' + (revealed > 0 ? revealed - 1 : 0) + '"') +
    head(ext, '接口坏 / 好两版并排', state, results.length ? revealed + '/' + results.length + ' 条' : '—') +
    '<div class="va-ext-panel-panels">' + cards + '</div>' + ticker +
    '<div class="va-ext-panel-foot"><span>接口片段随回放推进 · 结果仅保留最新 ' + maxVisible + ' 条</span>' +
    '<span>滚动窗口 <b>' + (visible.length ? (offset + 1) + '–' + (offset + visible.length) : '—') + '</b></span></div>' +
    '<i class="va-ext-panel-clock" data-ext-kind="clock" style="width:' + (p * 100).toFixed(2) + '%"></i></div>';
}

function renderArtifacts(ext, scene, p) {
  const artifacts = readArtifacts(ext, scene);
  if (!artifacts.length) return '';
  const states = artifacts.map(artifact => artifactState(artifact, p));
  const rechecking = states.filter(state => state.state === 'recheck').length;
  const passed = states.length - rechecking;
  const shownCount = Math.min(3, artifacts.length);
  const cards = artifacts.slice(0, shownCount).map((artifact, index) => {
    const state = states[index];
    const chips = state.revisions.slice(0, 4).map((revision, revisionIndex) =>
      '<span data-ext-revision-index="' + revisionIndex + '" data-ext-current="' +
      (revisionIndex === state.revisionIndex ? 'true' : 'false') + '">' + esc(revision) + '</span>'
    ).join('') + (state.revisions.length > 4 ? '<span>+' + (state.revisions.length - 4) + '</span>' : '');
    const note = state.state === 'recheck'
      ? '复检中' + (state.check ? ' · ' + state.check : '')
      : '已通过复检';
    return '<div class="va-ext-panel-artifact" data-ext-index="' + index + '" data-ext-state="' + state.state +
      '" data-ext-revision-index="' + state.revisionIndex + '" data-ext-revision="' + esc(state.revisions[state.revisionIndex]) +
      '" data-ext-revision-count="' + state.count + '" data-ext-local="' + state.local.toFixed(4) + '">' +
      '<div class="va-ext-panel-artifact-head"><b>' + esc(artifact.label) + '</b>' +
      '<em class="va-ext-panel-status">' + (state.state === 'recheck' ? '复检中' : '已通过') + '</em></div>' +
      '<div class="va-ext-panel-revs">' + chips + '</div>' +
      '<div class="va-ext-panel-progress"><i style="width:' + (state.local * 100).toFixed(2) + '%"></i></div>' +
      '<span class="va-ext-panel-artifact-note">' + esc(note) + '</span></div>';
  }).join('');
  const current = states[0];
  return open(scene, ext, 'artifacts', p,
    ' data-ext-total="' + artifacts.length + '" data-ext-rechecking="' + rechecking + '" data-ext-passed="' + passed + '"' +
    ' data-ext-active="0"') +
    head(ext, '并行产物换稿复检', artifacts.length + ' 路并行 · 独立换稿',
      '复检 ' + rechecking + ' · 通过 ' + passed) +
    '<div class="va-ext-panel-artifacts" style="--va-ext-cards:' + shownCount + '">' + cards + '</div>' +
    '<div class="va-ext-panel-foot"><span>各产物独立换稿 · 换稿后重新复检</span>' +
    '<span>' + esc(artifacts[0].label) + ' <b>' + esc(current.revisions[current.revisionIndex]) + '</b></span></div>' +
    '<i class="va-ext-panel-clock" data-ext-kind="clock" style="width:' + (p * 100).toFixed(2) + '%"></i></div>';
}

export function render(scene, context) {
  const ext = scene && typeof scene === 'object' ? scene.extension : null;
  if (!ext || typeof ext !== 'object' || !TYPES.has(String(ext.type || ''))) return '';
  const seconds = finite(context && context.time) ?? 0;
  const duration = Math.max(0.001, numberOr(scene.duration, 12));
  const p = clamp01(seconds / duration);
  if (resolveMode(ext) === 'artifacts') return renderArtifacts(ext, scene, p);
  return renderInterface(ext, scene, p);
}
