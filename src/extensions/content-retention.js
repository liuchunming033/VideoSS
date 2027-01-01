import {esc} from '../core/html.js';

/**
 * content-retention — optional extension strip (rendered below the main table).
 *
 * scene.extension.type : 'local-revision' | 'content-retention' | 'revision' | 'retraction'
 * scene.extension.mode : 'local-revision' (default) | 'retraction' (overrides the type)
 *
 * Local revision fields (extension.fields, else scene.items):
 *   {field|name|label|title, before|old|previous|text, after|new|current|value,
 *    changed?:boolean, source?, effectiveAt|date?}
 * Retraction fields (extension.nodes, else scene.items):
 *   [{label|title|source, text|value|summary, role|kind}] (2–5 nodes)
 *
 * Local revision shows old/new values side by side per field and moves the
 * review highlight one field at a time. Retraction shows a claim being withdrawn
 * and propagated along a chain. Missing data falls back to a labelled sample.
 */

const TYPE_LOCAL = new Set(['local-revision', 'content-retention', 'revision']);
const TYPE_RETRACT = new Set(['retraction']);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const text = value => typeof value === 'string' ? value : finite(value) ? String(value) : '';

function clean(value, fallback, limit) {
  const result = text(value).trim();
  return result ? result.slice(0, limit) : fallback;
}

function localFields(scene, ext) {
  const raw = Array.isArray(ext.fields) ? ext.fields : Array.isArray(scene.items) ? scene.items : [];
  return raw.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const name = clean(item.field ?? item.name ?? item.label ?? item.title, `字段 ${index + 1}`, 32);
    const before = text(item.before ?? item.old ?? item.previous ?? item.text).slice(0, 160);
    const after = text(item.after ?? item.new ?? item.current ?? item.value ?? item.text).slice(0, 160);
    const changed = typeof item.changed === 'boolean' ? item.changed : before !== after;
    return {
      name,
      before,
      after,
      changed,
      source: clean(item.source ?? item.cite ?? item.from, '', 48),
      date: clean(item.effectiveAt ?? item.date ?? item.asOf, '', 32)
    };
  }).filter(Boolean).slice(0, 4);
}

function sampleFields() {
  return [
    {name: '期限', before: '30 天', after: '45 天', changed: true, source: '修订记录 A', date: '2027-01-01'},
    {name: '范围', before: '标准版', after: '标准版', changed: false, source: '修订记录 A', date: ''},
    {name: '状态', before: '草稿', after: '生效', changed: true, source: '修订记录 B', date: '2027-01-01'}
  ];
}

function retractNodes(scene, ext) {
  const raw = Array.isArray(ext.nodes) ? ext.nodes : Array.isArray(scene.items) ? scene.items : [];
  return raw.map((item, index) => {
    if (typeof item === 'string') {
      return {label: `节点 ${index + 1}`, body: item.slice(0, 120), role: ''};
    }
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    return {
      label: clean(item.label ?? item.title ?? item.source, `节点 ${index + 1}`, 36),
      body: text(item.text ?? item.value ?? item.summary ?? '').slice(0, 140),
      role: clean(item.role ?? item.kind, '', 24)
    };
  }).filter(Boolean).slice(0, 5);
}

function sampleNodes() {
  return [
    {label: '原始记录', body: '原结论已更正', role: '撤回源'},
    {label: '摘要', body: '摘要仍引用旧结论', role: '一级传播'},
    {label: '下游回答', body: '回答继续复述旧数值', role: '二级传播'}
  ];
}

const css = `<style>
.va-ext-cr{box-sizing:border-box;display:flex;flex-direction:column;flex:none;width:100%;height:120px;max-height:100%;padding:7px 11px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid var(--va-accent);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:11px/1.25 system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}
.va-ext-cr *,.va-ext-cr *::before,.va-ext-cr *::after{box-sizing:border-box}
.va-ext-cr .va-ext-cr-head{display:flex;align-items:center;gap:7px;flex:none;height:16px;min-width:0;color:var(--va-muted);font-size:10px;line-height:1;white-space:nowrap}
.va-ext-cr .va-ext-cr-kicker{flex:none;color:var(--va-accent);font-weight:750;letter-spacing:.06em}
.va-ext-cr .va-ext-cr-meta{min-width:0;margin-left:auto;overflow:hidden;text-overflow:ellipsis;font-weight:600;font-variant-numeric:tabular-nums}
.va-ext-cr .va-ext-cr-progress{flex:1 1 auto;display:block;height:3px;min-width:16px;margin-left:4px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper))}
.va-ext-cr .va-ext-cr-progress i{display:block;height:100%;border-radius:2px;background:var(--va-accent)}
.va-ext-cr .va-ext-cr-tag{flex:none;padding:2px 4px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:600;line-height:1;letter-spacing:0}
.va-ext-cr .va-ext-cr-rows{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-height:0;margin-top:5px;overflow:hidden}
.va-ext-cr .va-ext-cr-row{display:grid;grid-template-columns:minmax(0,.6fr) minmax(0,1fr) 12px minmax(0,1.1fr) 40px;align-items:center;gap:5px;flex:1 1 0;min-height:0;padding:0 6px;overflow:hidden;border:1px solid transparent;border-left:2px solid var(--va-rule);border-radius:3px;background:var(--va-paper);color:var(--va-muted)}
.va-ext-cr .va-ext-cr-row[data-state=reviewed]{border-left-color:var(--va-rule);background:color-mix(in srgb,var(--va-soft) 28%,var(--va-paper))}
.va-ext-cr .va-ext-cr-row[data-state=active]{border-color:color-mix(in srgb,var(--va-accent) 40%,var(--va-rule));border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 38%,var(--va-paper))}
.va-ext-cr .va-ext-cr-field{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-weight:700;font-size:11px}
.va-ext-cr .va-ext-cr-row[data-state=pending] .va-ext-cr-field{color:var(--va-muted);font-weight:600}
.va-ext-cr .va-ext-cr-cell{display:flex;align-items:center;gap:4px;min-width:0;height:100%;overflow:hidden}
.va-ext-cr .va-ext-cr-mark{flex:none;display:grid;place-items:center;width:14px;height:14px;padding:0;border-radius:2px;border:1px solid var(--va-rule);color:var(--va-muted);background:var(--va-paper);font:700 9px/1 system-ui,sans-serif}
.va-ext-cr .va-ext-cr-value{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:1.2;color:var(--va-muted)}
.va-ext-cr .va-ext-cr-arrow{color:var(--va-rule);font:700 12px/1 system-ui,sans-serif;text-align:center}
.va-ext-cr .va-ext-cr-row[data-changed=true][data-state=active] .va-ext-cr-cell-before .va-ext-cr-value{text-decoration:line-through;text-decoration-color:var(--va-accent)}
.va-ext-cr .va-ext-cr-row[data-changed=true][data-state=active] .va-ext-cr-cell-after{border-radius:2px;background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper))}
.va-ext-cr .va-ext-cr-row[data-changed=true][data-state=active] .va-ext-cr-cell-after .va-ext-cr-mark{border-color:var(--va-accent);background:var(--va-accent);color:var(--va-paper)}
.va-ext-cr .va-ext-cr-row[data-changed=true][data-state=active] .va-ext-cr-cell-after .va-ext-cr-value,
.va-ext-cr .va-ext-cr-row[data-changed=true][data-state=reviewed] .va-ext-cr-cell-after .va-ext-cr-value{color:var(--va-ink);font-weight:700}
.va-ext-cr .va-ext-cr-row[data-changed=true][data-state=reviewed] .va-ext-cr-cell-after .va-ext-cr-mark{border-color:var(--va-accent);color:var(--va-accent)}
.va-ext-cr .va-ext-cr-row[data-changed=false][data-state=active] .va-ext-cr-cell-after .va-ext-cr-value{color:var(--va-ink)}
.va-ext-cr .va-ext-cr-state{justify-self:end;padding:2px 5px;border:1px solid var(--va-rule);border-radius:99px;color:var(--va-muted);font-size:9px;font-weight:700;line-height:1.1;white-space:nowrap}
.va-ext-cr .va-ext-cr-row[data-state=active] .va-ext-cr-state{border-color:var(--va-accent);color:var(--va-accent)}
.va-ext-cr .va-ext-cr-row[data-changed=true][data-state=reviewed] .va-ext-cr-state{border-color:color-mix(in srgb,var(--va-accent) 45%,var(--va-rule));color:var(--va-accent)}
.va-ext-cr .va-ext-cr-chain{display:flex;align-items:stretch;gap:0;flex:1 1 auto;min-height:0;margin-top:5px;overflow:hidden}
.va-ext-cr .va-ext-cr-node{display:flex;flex-direction:column;justify-content:center;gap:1px;flex:1 1 0;min-width:0;padding:4px 7px;overflow:hidden;border:1px dashed var(--va-rule);border-radius:3px;background:var(--va-paper);color:var(--va-muted)}
.va-ext-cr .va-ext-cr-node[data-state=withdrawn]{border:1px solid color-mix(in srgb,var(--va-accent) 45%,var(--va-rule));background:color-mix(in srgb,var(--va-accent) 7%,var(--va-paper));color:var(--va-ink)}
.va-ext-cr .va-ext-cr-node[data-state=current]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 44%,var(--va-paper));box-shadow:0 0 0 1px color-mix(in srgb,var(--va-accent) 28%,transparent)}
.va-ext-cr .va-ext-cr-role{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:9px;font-weight:650;line-height:1.15}
.va-ext-cr .va-ext-cr-node[data-state=withdrawn] .va-ext-cr-role{color:var(--va-accent)}
.va-ext-cr .va-ext-cr-node-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;font-weight:750;line-height:1.2}
.va-ext-cr .va-ext-cr-node-body{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;line-height:1.2}
.va-ext-cr .va-ext-cr-node[data-state=withdrawn] .va-ext-cr-node-body{text-decoration:line-through;text-decoration-color:var(--va-accent)}
.va-ext-cr .va-ext-cr-link{flex:none;display:grid;place-items:center;width:20px;color:var(--va-rule);font:700 12px/1 system-ui,sans-serif}
.va-ext-cr .va-ext-cr-link[data-state=active]{color:var(--va-accent)}
</style>`;

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object') return '';
  const isRetract = ext.mode === 'retraction' || (!TYPE_LOCAL.has(ext.type) && TYPE_RETRACT.has(ext.type));
  if (!isRetract && !TYPE_LOCAL.has(ext.type)) return '';

  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  if (isRetract) {
    let nodes = retractNodes(scene, ext);
    const sample = nodes.length === 0;
    if (sample) nodes = sampleNodes();
    if (!nodes.length) return '';
    const activeIndex = Math.min(nodes.length - 1, Math.floor(progress * nodes.length));
    const complete = progress >= 1;
    const propagated = activeIndex + 1;
    const items = nodes.map((node, index) => {
      const state = index < activeIndex || (complete && index === activeIndex)
        ? index === activeIndex && !complete ? 'current' : 'withdrawn'
        : index === activeIndex ? 'current' : 'pending';
      return `<div class="va-ext-cr-node" data-state="${state}" data-node-index="${index}" title="${esc(node.body)}">` +
        (node.role ? `<span class="va-ext-cr-role">${esc(node.role)}</span>` : '') +
        `<b class="va-ext-cr-node-label" title="${esc(node.label)}">${esc(node.label)}</b>` +
        `<span class="va-ext-cr-node-body">${esc(node.body || '—')}</span>` +
        `</div>`;
    });
    const chain = [];
    items.forEach((item, index) => {
      if (index > 0) {
        chain.push(`<span class="va-ext-cr-link" data-state="${index <= activeIndex ? 'active' : 'pending'}" aria-hidden="true">→</span>`);
      }
      chain.push(item);
    });
    return css +
      `<div class="va-ext-cr" role="group" aria-label="撤回传播" data-ext-type="${esc(ext.type)}" data-ext-active="${propagated}" data-ext-state="${complete ? 'complete' : progress <= 0 ? 'idle' : 'propagating'}">` +
        `<div class="va-ext-cr-head"><span class="va-ext-cr-kicker">撤回传播 · retraction</span>${sample ? '<span class="va-ext-cr-tag">示例数据</span>' : ''}` +
          `<span class="va-ext-cr-progress" aria-hidden="true"><i style="width:${(progress * 100).toFixed(1)}%"></i></span>` +
          `<span class="va-ext-cr-meta">${propagated} / ${nodes.length} 节点已同步</span></div>` +
        `<div class="va-ext-cr-chain">${chain.join('')}</div>` +
      `</div>`;
  }

  let fields = localFields(scene, ext);
  const sample = fields.length === 0;
  if (sample) fields = sampleFields();
  if (!fields.length) return '';
  const activeIndex = Math.min(fields.length - 1, Math.floor(progress * fields.length));
  const complete = progress >= 1;
  const changedCount = fields.filter(field => field.changed).length;
  const activeField = fields[activeIndex];

  const rows = fields.map((field, index) => {
    let state = index === activeIndex ? 'active' : index < activeIndex ? 'reviewed' : 'pending';
    if (complete) state = 'reviewed';
    const label = state === 'pending' ? '待审' : state === 'active' ? '比对中' : field.changed ? '已改' : '未变';
    const provenance = [field.source, field.date].filter(Boolean).join(' · ');
    return `<div class="va-ext-cr-row" data-state="${state}" data-changed="${field.changed}" data-field-index="${index}" title="${esc(`${field.name}${provenance ? ' · ' + provenance : ''}`)}">` +
      `<span class="va-ext-cr-field" title="${esc(field.name)}">${esc(field.name)}</span>` +
      `<span class="va-ext-cr-cell va-ext-cr-cell-before"><span class="va-ext-cr-mark" aria-hidden="true">旧</span><span class="va-ext-cr-value">${esc(field.before || '—')}</span></span>` +
      `<span class="va-ext-cr-arrow" aria-hidden="true">→</span>` +
      `<span class="va-ext-cr-cell va-ext-cr-cell-after"><span class="va-ext-cr-mark" aria-hidden="true">新</span><span class="va-ext-cr-value">${esc(field.after || '—')}</span></span>` +
      `<span class="va-ext-cr-state">${label}</span>` +
      `</div>`;
  }).join('');

  const meta = [`${changedCount} 处变更`, activeField.source, activeField.date].filter(Boolean).join(' · ');
  return css +
    `<div class="va-ext-cr" role="group" aria-label="字段级局部修订" data-ext-type="${esc(ext.type)}" data-ext-active="${activeIndex}" data-ext-state="${complete ? 'complete' : progress <= 0 ? 'idle' : 'reviewing'}">` +
      `<div class="va-ext-cr-head"><span class="va-ext-cr-kicker">字段级修订 · local revision</span>${sample ? '<span class="va-ext-cr-tag">示例数据</span>' : ''}` +
        `<span class="va-ext-cr-progress" aria-hidden="true"><i style="width:${(progress * 100).toFixed(1)}%"></i></span>` +
        `<span class="va-ext-cr-meta" title="${esc(meta)}">${esc(meta)}</span></div>` +
      `<div class="va-ext-cr-rows">${rows}</div>` +
    `</div>`;
}
