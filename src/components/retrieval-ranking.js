import {esc} from '../core/html.js';
import {coverTones} from '../themes/editorial.js';
import {itemIcon} from '../visuals/index.js';

const documentTones = [coverTones.research[0], coverTones.engineering[0], coverTones.quality[0], coverTones.insight[0], 'var(--va-ink)'];
const termTones = [coverTones.research[0], coverTones.engineering[0], coverTones.insight[0]];
const SCORE_AT = .35;
const RANK_AT = .72;

const css = `
.va-ranking{font:14px/1.25 system-ui,sans-serif;color:var(--va-ink)}
.va-ranking .va-ranking-steps{display:flex;gap:13px;align-items:center;margin-bottom:9px;color:var(--va-muted);font-size:12px}
.va-ranking .va-ranking-step{padding:5px 0;border-bottom:2px solid transparent;white-space:nowrap}
.va-ranking .va-ranking-step[aria-current=step]{border-color:var(--va-secondary);color:var(--va-ink);font-weight:750}
.va-ranking .va-ranking-grid{display:grid;grid-template-columns:48px minmax(124px,1.45fr) repeat(var(--va-rank-terms),minmax(0,1fr)) minmax(130px,1.34fr);align-items:center;gap:8px;padding:0 9px}
.va-ranking .va-ranking-head{min-height:30px;color:var(--va-muted);font-size:12px;border-bottom:1px solid var(--va-rule);margin-bottom:5px}
.va-ranking .va-ranking-key{min-width:0;color:var(--va-rank-term);font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ranking .va-ranking-key::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;background:currentColor;vertical-align:1px}
.va-ranking .va-ranking-rows{display:grid;align-content:start;gap:5px;min-height:calc(var(--va-rank-count) * 47px - 5px)}
.va-ranking .va-ranking-row{height:42px;border-radius:4px;border:1px solid var(--va-rule);border-left:3px solid var(--va-rank-doc);background:linear-gradient(var(--va-paper),var(--va-soft))}
.va-ranking .va-ranking-row[data-rank="1"]{background:linear-gradient(var(--va-paper),var(--va-highlight,var(--va-soft)));border-color:var(--va-rank-doc)}
.va-ranking .va-ranking-document{min-width:0;display:grid;gap:2px}
.va-ranking .va-ranking-document :is(b,small),.va-ranking .va-ranking-value{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-ranking .va-ranking-document small{color:var(--va-muted);font-size:11px}
.va-ranking .va-ranking-identity{display:flex;gap:5px;align-items:center}
.va-ranking .va-ranking-badge{width:23px;height:23px;display:grid;place-items:center;border-radius:4px;color:var(--va-paper);background:var(--va-rank-doc);font:750 12px/1 system-ui,sans-serif}
.va-ranking .va-ranking-position{font-size:12px;color:var(--va-muted);font-variant-numeric:tabular-nums}
.va-ranking .va-ranking-cell{min-width:0;font-size:12px;font-weight:700;color:var(--va-rank-term);font-variant-numeric:tabular-nums}
.va-ranking .va-ranking-cell[data-match=miss]{color:var(--va-muted);font-weight:450}
.va-ranking .va-ranking-total{min-width:0;display:grid;gap:3px}
.va-ranking .va-ranking-total b{font-size:15px;line-height:1.05;font-variant-numeric:tabular-nums}
.va-ranking .va-ranking-track{height:6px;display:flex;overflow:hidden;border-radius:2px;background:var(--va-rule)}
.va-ranking .va-ranking-segment{height:100%;flex:none;background:var(--va-rank-term)}
.va-ranking .va-ranking-segment+.va-ranking-segment{box-shadow:inset 1px 0 var(--va-paper)}
[data-theme=night] .va-ranking :is(.va-ranking-key,.va-ranking-cell[data-match=hit]){color:color-mix(in srgb,var(--va-ink) 70%,var(--va-rank-term))}
[data-theme=night] .va-ranking .va-ranking-badge{background:color-mix(in srgb,var(--va-ink) 70%,var(--va-rank-doc))}
`;

// Use the decimal form of each input number, so e.g. 0.1 + 0.2 and 0.3 tie.
function decimalParts(number) {
 const [mantissa, exponent = '0'] = String(number).split('e');
 const [whole, fraction = ''] = mantissa.split('.');
 return {digits:BigInt(whole + fraction), places:fraction.length - Number(exponent)};
}

function formatDecimal(units, places) {
 const digits = String(units).replace(/0+$/, '');
 const point = String(units).length - places;
 // Scientific notation avoids hundreds of leading/trailing zeroes, without rounding.
 if (point < -5 || point > 21) return digits[0] + (digits.length > 1 ? '.' + digits.slice(1) : '') + 'e' + (point - 1);
 if (point <= 0) return '0.' + '0'.repeat(-point) + digits;
 if (point >= digits.length) return digits.padEnd(point, '0');
 return digits.slice(0, point) + '.' + digits.slice(point);
}

function scoreDocuments(items) {
 const parts = items.map(item => item.scores.map(score => score === null ? null : decimalParts(score)));
 const places = Math.max(...parts.flat().filter(Boolean).map(part => part.places));
 return items.map((item, index) => {
  const units = parts[index].reduce((sum, part) => part ? sum + part.digits * 10n ** BigInt(places - part.places) : sum, 0n);
  return {item, index, units, total:formatDecimal(units, places)};
 });
}

const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => 1 - (1 - clamp(value)) ** 3;

export function render(scene, context) {
 const {queryTerms, items, duration} = scene;
 const matchCue = context.cue({at:0,duration:SCORE_AT * duration,preset:'fade-up'});
 const scoreCue = context.cue({at:SCORE_AT * duration,duration:(RANK_AT - SCORE_AT) * duration,preset:'wipe'});
 const rankCue = context.cue({at:RANK_AT * duration,duration:(1 - RANK_AT) * duration,preset:'slide-left'});
 const time = context.time;
 const phase = time >= rankCue.at ? 'rank' : time >= scoreCue.at ? 'score' : 'match';
 const documents = scoreDocuments(items);
 const byRank = [...documents].sort((a, b) => a.units === b.units ? a.index - b.index : a.units > b.units ? -1 : 1);
 const base = Math.max(...items.flatMap(item => item.scores));
 const limit = Math.max(...items.map(item => item.scores.reduce((sum, score) => sum + (score ?? 0) / base, 0)));
 const steps = [['match','匹配候选'], ['score','分解总分'], ['rank','按总分排序']];
 const stepper = steps.map(([id, label]) => `<span class="va-ranking-step"${phase === id ? ' aria-current="step"' : ''}>${label}</span>`).join('<span aria-hidden="true">→</span>');
 const keys = queryTerms.map((term, index) => `<b class="va-ranking-key" data-term-index="${index}" style="--va-rank-term:${termTones[index]}" title="${esc(term)}">${esc(term)}</b>`).join('');

 const order = phase === 'rank' ? byRank : documents;
 const rows = order.map(({item, index, total}, position) => {
  const matchAt = matchCue.at + (.07 + index * .71 / items.length) * matchCue.duration;
  if (phase === 'match' && time < matchAt) return '';
  const scoreAt = scoreCue.at + index * .78 / items.length * scoreCue.duration;
  const showScore = phase === 'rank' || phase === 'score' && time >= scoreAt;
  const rank = phase === 'rank' ? position + 1 : null;
  const entry = phase === 'match' ? ease((time - matchAt) / (.14 * matchCue.duration)) : 1;
  const barProgress = phase === 'rank' ? 1 : ease((time - scoreAt) / (.19 * scoreCue.duration));
   const shiftProgress = rank ? ease((time - rankCue.at) / (.53 * rankCue.duration)) : 0;
   const rankShift = rank ? (index-position)*47*(1-shiftProgress) : 0;
   const sideShift = rank && index!==position ? Math.sign(index-position) * 12 * Math.sin(Math.PI*shiftProgress) : 0;
  const cells = item.scores.map((score, termIndex) => {
   const hit = score !== null;
   const label = hit ? showScore ? String(score) : '命中' : '—';
   const tooltip = `${queryTerms[termIndex]}：${hit ? label : '未命中'}`;
   return `<span class="va-ranking-cell va-ranking-value" data-term-index="${termIndex}" data-match="${hit ? 'hit' : 'miss'}"${showScore && hit ? ` data-score="${score}"` : ''} style="--va-rank-term:${termTones[termIndex]}" title="${esc(tooltip)}">${label}</span>`;
  }).join('');
  const bars = showScore ? item.scores.map((score, termIndex) => score === null ? '' : `<i class="va-ranking-segment" data-term-index="${termIndex}" style="--va-rank-term:${termTones[termIndex]};width:${(score / base / limit * barProgress * 100).toFixed(4)}%"></i>`).join('') : '';
   return `<div class="va-ranking-grid va-ranking-row" data-document-id="${esc(item.title)}" data-document-index="${index}"${showScore ? ` data-total="${total}"` : ''}${rank ? ` data-rank="${rank}"` : ''} style="--va-rank-doc:${documentTones[index]};opacity:${entry.toFixed(4)};z-index:${rank ? byRank.length+1-rank : 0};transform:translate(${sideShift.toFixed(2)}px,${(rankShift+(1-entry)*7).toFixed(2)}px)">
   <span class="va-ranking-identity">${rank ? `<b class="va-ranking-position" aria-label="第 ${rank} 名">${rank}</b>` : ''}<span class="va-ranking-badge" title="候选 ${index + 1}">${String.fromCharCode(65 + index)}</span></span>
    <span class="va-ranking-document"><b title="${esc(item.title)}">${itemIcon(item,{size:14})}${esc(item.title)}</b>${item.text ? `<small title="${esc(item.text)}">${esc(item.text)}</small>` : ''}</span>${cells}
   <span class="va-ranking-total">${showScore ? `<b class="va-ranking-value" title="${total}">${total}</b><span class="va-ranking-track" aria-hidden="true">${bars}</span>` : ''}</span></div>`;
 }).join('');

 return `<style>${css}</style><div class="va-ranking" data-ranking-phase="${phase}" style="--va-rank-terms:${queryTerms.length};--va-rank-count:${items.length}">
  <div class="va-ranking-steps">${stepper}</div><div class="va-ranking-grid va-ranking-head"><span>${phase === 'rank' ? '排名' : '候选'}</span><span>文档</span>${keys}<span>${phase === 'match' ? '总分（待计算）' : '总分 · 词项贡献'}</span></div><div class="va-ranking-rows">${rows}</div></div>`;
}
