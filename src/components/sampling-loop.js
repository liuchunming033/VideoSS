import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// sampling-loop: a fixed candidate set is scored by softmax at a low and a high
// temperature. Each round samples with a fixed golden-ratio quantile, appends
// the picked token to the context, and feeds it back as the next round's logits
// (each earlier pick of a candidate adds `feedback` to its logit). Pure time.
function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function softmax(logits, temperature) {
  const scaled = logits.map(logit => logit / temperature);
  const max = Math.max(...scaled);
  const exps = scaled.map(value => Math.exp(value - max));
  const total = exps.reduce((sum, value) => sum + value, 0) || 1;
  return exps.map(value => value / total);
}

function quantile(side, roundIndex) {
  const value = 0.5 + (side + 1) * (roundIndex + 1) * 0.6180339887498949;
  return value - Math.floor(value);
}

function pick(probs, q) {
  let cumulative = 0;
  let chosen = probs.length - 1;
  for (let i = 0; i < probs.length; i++) {
    cumulative += probs[i];
    if (q < cumulative - 1e-12) { chosen = i; break; }
  }
  return chosen;
}

const easeOut = p => 1 - (1 - clamp(p)) ** 3;

const css = `<style>
.va-sampling-loop{--va-sl-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-sl-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:7px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-sl-sans);text-align:left}
.va-sampling-loop *{box-sizing:border-box}
.va-sampling-loop .va-sl-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}
.va-sampling-loop .va-sl-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em}
.va-sampling-loop .va-sl-status{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:11px;font-weight:600;white-space:nowrap}
.va-sampling-loop .va-sl-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;flex:1 1 auto;min-height:0}
.va-sampling-loop .va-sl-col{display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0;padding:8px 11px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:5px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));overflow:hidden}
.va-sampling-loop .va-sl-col-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:8px}
.va-sampling-loop .va-sl-temp{color:var(--va-ink);font:750 12.5px/1.2 var(--va-sl-mono);font-variant-numeric:tabular-nums}
.va-sampling-loop .va-sl-mode{color:var(--va-muted);font-size:10.5px;font-weight:600;white-space:nowrap}
.va-sampling-loop .va-sl-input{display:flex;flex:none;align-items:center;gap:5px;min-width:0;padding:3px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:3px;background:var(--va-paper);font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden}
.va-sampling-loop .va-sl-input-label{flex:none;color:var(--va-muted);font-size:9.5px;font-weight:750;letter-spacing:.06em}
.va-sampling-loop .va-sl-prompt{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-weight:500}
.va-sampling-loop .va-sl-chip{flex:none;display:inline-block;padding:1px 4px;border-radius:2px;background:color-mix(in srgb,var(--va-soft) 70%,var(--va-paper));color:var(--va-ink);font:700 10.5px/1.3 var(--va-sl-mono);font-style:normal}
.va-sampling-loop .va-sl-chip.last{background:color-mix(in srgb,var(--va-accent) 16%,var(--va-paper));color:var(--va-accent)}
.va-sampling-loop .va-sl-plot{display:flex;align-items:stretch;gap:7px;flex:1 1 auto;min-height:0;min-width:0;padding-top:2px}
.va-sampling-loop .va-sl-bar{display:flex;flex-direction:column;align-items:stretch;gap:2px;flex:1 1 0;min-width:0;min-height:0;text-align:center}
.va-sampling-loop .va-sl-prob{flex:none;color:var(--va-muted);font:650 10px/1.2 var(--va-sl-mono);font-variant-numeric:tabular-nums}
.va-sampling-loop .va-sl-bar[data-selected="true"] .va-sl-prob{color:var(--va-accent);font-weight:800}
.va-sampling-loop .va-sl-track{position:relative;display:block;flex:1 1 auto;min-height:0;border-bottom:1px solid color-mix(in srgb,var(--va-rule) 50%,var(--va-paper))}
.va-sampling-loop .va-sl-fill{position:absolute;left:6%;right:6%;bottom:0;display:block;min-height:3px;border-radius:3px 3px 0 0;background:color-mix(in srgb,var(--va-rule) 30%,var(--va-paper))}
.va-sampling-loop .va-sl-bar[data-selected="true"] .va-sl-fill{background:var(--va-accent)}
.va-sampling-loop .va-sl-token{flex:none;display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-size:11px;font-weight:650;line-height:1.4}
.va-sampling-loop .va-sl-bar[data-selected="true"] .va-sl-token{color:var(--va-accent);font-weight:800}
.va-sampling-loop .va-sl-token .va-icon{display:inline-block;vertical-align:-2px;margin-right:2px}
.va-sampling-loop .va-sl-out{display:flex;flex:none;align-items:center;gap:5px;min-width:0;min-height:22px;padding-top:4px;border-top:1px solid color-mix(in srgb,var(--va-rule) 30%,var(--va-paper));font-size:10px;line-height:1.3;white-space:nowrap;overflow:hidden}
.va-sampling-loop .va-sl-out-label{flex:none;color:var(--va-muted);font-size:9.5px;font-weight:750;letter-spacing:.06em}
.va-sampling-loop .va-sl-out-token{flex:none;max-width:46%;overflow:hidden;text-overflow:ellipsis;padding:1px 6px;border-radius:3px;background:var(--va-accent);color:var(--va-paper);font:750 12px/1.4 var(--va-sl-mono)}
.va-sampling-loop .va-sl-out-note{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-weight:600}
.va-sampling-loop .va-sl-out-wait{color:var(--va-muted);font-weight:600}
</style>`;

export function render(scene, context) {
  const duration = num(scene.duration, 0);
  if (!(duration > 0)) return '';
  const items = (Array.isArray(scene.items) ? scene.items : []).slice(0, 5)
    .filter(item => item && typeof item === 'object')
    .map((item, index) => ({
      title: String(item.title ?? item.token ?? ('候选 ' + (index + 1))),
      value: clamp(num(item.value, 0), -20, 20),
      icon: item.icon
    }));
  if (items.length < 2) return '';

  const rawTemps = Array.isArray(scene.temperatures) ? scene.temperatures : [];
  const temperatures = [
    round(clamp(num(rawTemps[0], 0.2), 0.05, 4)),
    round(clamp(num(rawTemps[1], 1.4), 0.05, 4))
  ];
  const rounds = clamp(Math.round(num(scene.rounds, 3)), 1, 6);
  const feedback = clamp(num(scene.feedback, 0.35), 0, 2);
  const prompt = String(scene.prompt ?? '当前上下文');
  const time = clamp(num(context && context.time, 0), 0, duration);
  const roundLength = duration / rounds;
  const roundIndex = Math.min(rounds - 1, Math.floor(time / roundLength));
  const roundStart = roundIndex * roundLength;
  const u = clamp((time - roundStart) / roundLength);

  // Register exactly one cue per phase change; all stay inside the scene.
  const cue = at => {
    const start = round(clamp(at, 0, Math.max(0, duration - 0.001)));
    context.cue({at: start, duration: Math.min(0.25, Math.max(1e-6, duration - start)), preset: 'none'});
  };
  for (let r = 0; r < rounds; r++) {
    const start = r * roundLength;
    cue(start);
    cue(start + roundLength * 0.5);
  }

  let phase = 'input';
  if (time >= duration - 1e-6) phase = 'complete';
  else if (u >= 0.72) phase = 'append';
  else if (u >= 0.5) phase = 'sample';
  else if (u >= 0.14) phase = 'distribute';
  const sampled = u >= 0.5;
  const phaseLabel = phase === 'input' ? '读取本轮输入' : phase === 'distribute' ? '按温度计算分布'
    : phase === 'sample' ? '按分位采样' : phase === 'append' ? '选中词写回对话' : '采样循环完成';

  const columns = temperatures.map((temperature, side) => {
    const history = [];
    const probsByRound = [];
    const picks = [];
    for (let r = 0; r < rounds; r++) {
      const counts = new Array(items.length).fill(0);
      for (const picked of history) counts[picked] += 1;
      const logits = items.map((item, i) => item.value + feedback * counts[i]);
      const probs = softmax(logits, temperature);
      probsByRound.push(probs);
      const chosen = pick(probs, quantile(side, r));
      picks.push(chosen);
      history.push(chosen);
    }
    const probs = probsByRound[roundIndex];
    const from = roundIndex === 0 ? items.map(() => 1 / items.length) : probsByRound[roundIndex - 1];
    let shown = probs;
    if (u < 0.14) shown = from;
    else if (u < 0.5) {
      const eased = easeOut((u - 0.14) / 0.36);
      shown = probs.map((p, i) => from[i] + (p - from[i]) * eased);
    }
    const selected = sampled ? picks[roundIndex] : -1;
    const token = selected >= 0 ? items[selected].title : '';
    const past = picks.slice(0, roundIndex);
    const inputText = prompt + (past.length ? ' ' + past.map(i => items[i].title).join(' ') : '');
    const chips = past.map((i, k) => '<i class="va-sl-chip' + (k === past.length - 1 ? ' last' : '') + '">' + esc(items[i].title) + '</i>').join('');
    const bars = items.map((item, i) => {
      const p = clamp(num(shown[i], 0));
      const isSelected = selected === i;
      return '<div class="va-sl-bar" data-candidate-index="' + i + '" data-prob="' + round(p) + '" data-selected="' + isSelected + '">' +
        '<span class="va-sl-prob">' + Math.round(p * 100) + '%</span>' +
        '<span class="va-sl-track"><i class="va-sl-fill" style="height:' + round(p * 100) + '%"></i></span>' +
        '<span class="va-sl-token">' + (isSelected ? '✓ ' : '') + itemIcon(item, {size: 12}) + esc(item.title) + '</span></div>';
    }).join('');
    const mode = temperature <= 0.45 ? '低温 · 更确定' : temperature >= 1.05 ? '高温 · 更发散' : '中温 · 折中';
    const outNote = roundIndex < rounds - 1 ? '写入对话 → 下一轮输入' : '写入对话 · 生成结束';
    const out = sampled
      ? '<b class="va-sl-out-token" data-selected-token="' + esc(token) + '">' + esc(token) + '</b><span class="va-sl-out-note">' + outNote + '</span>'
      : '<span class="va-sl-out-wait">比较候选，等待采样…</span>';
    return '<section class="va-sl-col" data-temperature="' + temperature + '" data-selected-token="' + esc(token) + '">' +
      '<div class="va-sl-col-head"><span class="va-sl-temp">T = ' + temperature.toFixed(2) + '</span><span class="va-sl-mode">' + mode + '</span></div>' +
      '<div class="va-sl-input" title="' + esc(inputText) + '"><span class="va-sl-input-label">输入</span><span class="va-sl-prompt">' + esc(prompt) + '</span>' + chips + '</div>' +
      '<div class="va-sl-plot">' + bars + '</div>' +
      '<div class="va-sl-out"><span class="va-sl-out-label">采样</span>' + out + '</div></section>';
  }).join('');

  return css + '<div class="va-sampling-loop" data-sampling-loop-phase="' + phase + '" data-round="' + (roundIndex + 1) +
    '" data-rounds="' + rounds + '" role="group" aria-label="温度采样与上下文回灌">' +
    '<div class="va-sl-head"><span class="va-sl-eyebrow">SAMPLING LOOP</span>' +
    '<span class="va-sl-status">第 ' + (roundIndex + 1) + ' / ' + rounds + ' 轮 · ' + phaseLabel + '</span></div>' +
    '<div class="va-sl-cols">' + columns + '</div></div>';
}
