import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// filmstrip-review: a large preview shows the current frame while a filmstrip
// accumulates one cell per moment. Review marks raise a flag at the matching
// cell; after a re-render the SAME cell flips from issue to passed and every
// counter follows. Items with status "issue" stay open; "fixed" resolves after
// the re-render pass; "ok" is clean from the start. Optional scene.marks are
// additional flagged indices (number or {index,label}); status "fixed" still
// decides whether a mark resolves. Pure function of context.time.

const css = `<style>
.va-fr{display:flex;flex-direction:column;gap:7px;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 14px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;text-align:left;overflow:hidden}
.va-fr *{box-sizing:border-box}
.va-fr-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}
.va-fr-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em;white-space:nowrap}
.va-fr-meta{min-width:0;color:var(--va-muted);font:600 10.5px/1.2 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-fr-main{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:12px;flex:1 1 auto;min-height:0;min-width:0}
.va-fr-screen{position:relative;min-width:0;min-height:0;border:1px solid color-mix(in srgb,var(--va-rule) 45%,var(--va-paper));border-radius:5px;background:color-mix(in srgb,var(--va-soft) 64%,var(--va-paper));overflow:hidden}
.va-fr-screen>svg{position:absolute;inset:0;display:block;width:100%;height:100%}
.va-fr-sky{fill:color-mix(in srgb,var(--va-soft) 84%,var(--va-paper))}
.va-fr-bloom{fill:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 64%,var(--va-paper));opacity:.86}
.va-fr-hill1{fill:color-mix(in srgb,var(--va-accent) 26%,var(--va-paper))}
.va-fr-hill2{fill:color-mix(in srgb,var(--va-accent) 14%,var(--va-paper))}
.va-fr-bar{fill:color-mix(in srgb,var(--va-paper) 66%,var(--va-accent));opacity:.72}
.va-fr-tag{position:absolute;left:8px;top:7px;padding:2px 6px;border-radius:2px;background:color-mix(in srgb,var(--va-paper) 84%,transparent);color:var(--va-muted);font:650 9.5px/1.25 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;letter-spacing:.02em;white-space:nowrap}
.va-fr-badge{position:absolute;right:8px;top:7px;display:inline-flex;align-items:center;gap:5px;max-width:58%;padding:3px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 50%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-paper) 88%,transparent);color:var(--va-muted);font-size:10.5px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden}
.va-fr-badge span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-fr-badge[data-status="issue"]{border-color:var(--va-accent);color:var(--va-accent)}
.va-fr-badge[data-status="passed"]{border-color:var(--va-secondary);color:var(--va-secondary)}
.va-fr-badge[data-status="ok"]{border-color:color-mix(in srgb,var(--va-secondary) 50%,var(--va-paper));color:var(--va-secondary)}
.va-fr-name{position:absolute;left:8px;bottom:7px;max-width:calc(100% - 16px);padding:2px 6px;border-radius:2px;background:color-mix(in srgb,var(--va-paper) 84%,transparent);color:var(--va-ink);font-size:10.5px;font-weight:700;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-fr-scan{position:absolute;top:0;bottom:0;width:2px;background:var(--va-accent);box-shadow:0 0 0 5px color-mix(in srgb,var(--va-accent) 9%,transparent);opacity:.7;pointer-events:none}
.va-fr-sweep{position:absolute;top:0;bottom:0;width:3px;background:var(--va-secondary);box-shadow:0 0 0 8px color-mix(in srgb,var(--va-secondary) 12%,transparent);pointer-events:none}
.va-fr-check{position:absolute;right:4px;top:4px;display:block;width:12px;height:12px;border-radius:50%;background:var(--va-secondary)}
.va-fr-check::after{content:"";position:absolute;left:3.5px;top:2px;width:4px;height:6px;border-right:1.5px solid var(--va-paper);border-bottom:1.5px solid var(--va-paper);transform:rotate(45deg)}
.va-fr-flag{position:absolute;right:5px;top:3px;display:block;width:9px;height:13px}
.va-fr-flag::before{content:"";position:absolute;left:0;top:0;width:1.5px;height:13px;background:var(--va-accent)}
.va-fr-flag::after{content:"";position:absolute;left:1.5px;top:0;width:0;height:0;border-top:4px solid transparent;border-bottom:4px solid transparent;border-left:7px solid var(--va-accent)}
.va-fr-dot{position:absolute;right:6px;top:6px;display:block;width:7px;height:7px;border-radius:50%;border:1.5px solid var(--va-muted);background:color-mix(in srgb,var(--va-paper) 70%,var(--va-muted))}
.va-fr-checkmini{display:block;width:10px;height:10px;border-radius:50%;background:var(--va-secondary);position:relative}
.va-fr-checkmini::after{content:"";position:absolute;left:3px;top:1.5px;width:3px;height:5px;border-right:1.5px solid var(--va-paper);border-bottom:1.5px solid var(--va-paper);transform:rotate(45deg)}
.va-fr-flagmini{display:block;width:9px;height:12px;position:relative}
.va-fr-flagmini::before{content:"";position:absolute;left:0;top:0;width:1.5px;height:12px;background:var(--va-accent)}
.va-fr-flagmini::after{content:"";position:absolute;left:1.5px;top:0;width:0;height:0;border-top:3.5px solid transparent;border-bottom:3.5px solid transparent;border-left:6px solid var(--va-accent)}
.va-fr-ringmini{display:block;width:9px;height:9px;border-radius:50%;border:2px solid color-mix(in srgb,var(--va-muted) 70%,var(--va-paper));border-top-color:var(--va-accent)}
.va-fr-report{display:flex;flex-direction:column;min-width:0;min-height:0;gap:3px;padding:3px 0 1px;overflow:hidden}
.va-fr-rephead{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-width:0}
.va-fr-stage{flex:none;color:var(--va-accent);font-size:10px;font-weight:750;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-fr-rtitle{display:flex;align-items:center;gap:5px;min-width:0;color:var(--va-ink);font-size:13.5px;font-weight:750;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-fr-rtitle .va-icon{flex:none;display:block}
.va-fr-rtitle span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-fr-rtext{display:-webkit-box;min-width:0;margin:0;overflow:hidden;color:var(--va-muted);font-size:11px;font-weight:400;line-height:1.4;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-fr-mark{display:inline-block;align-self:flex-start;max-width:100%;padding:1px 5px;border:1px solid color-mix(in srgb,var(--va-accent) 50%,var(--va-paper));border-radius:2px;color:var(--va-accent);font-size:9.5px;font-weight:650;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-fr-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:auto;flex:none}
.va-fr-stat{display:flex;flex-direction:column;gap:1px;min-width:0;padding:4px 6px 3px;border:1px solid color-mix(in srgb,var(--va-rule) 36%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-paper) 72%,transparent)}
.va-fr-stat b{font:750 19px/1 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-fr-stat small{color:var(--va-muted);font-size:9.5px;font-weight:600;line-height:1.2;white-space:nowrap}
.va-fr-stat[data-kind="issue"] b{color:var(--va-accent)}
.va-fr-stat[data-kind="fixed"] b{color:var(--va-secondary)}
.va-fr-stat[data-kind="open"] b{color:var(--va-accent)}
.va-fr-strip{display:grid;gap:7px;flex:none;min-height:0;min-width:0;height:58px;max-height:58px}
.va-fr-stripitem{display:flex;flex-direction:column;gap:3px;min-width:0;min-height:0;overflow:hidden}
.va-fr-thumb{position:relative;flex:none;width:100%;height:33px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:3px;overflow:hidden;background:linear-gradient(135deg,color-mix(in srgb,var(--va-soft) 74%,var(--va-paper)),color-mix(in srgb,var(--va-paper) 72%,var(--va-soft)))}
.va-fr-thumb[data-tone="1"]{background:linear-gradient(135deg,color-mix(in srgb,var(--va-accent) 18%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 72%,var(--va-paper)))}
.va-fr-thumb[data-tone="2"]{background:linear-gradient(135deg,color-mix(in srgb,var(--va-highlight,var(--va-accent)) 34%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 74%,var(--va-paper)))}
.va-fr-thumb[data-tone="3"]{background:linear-gradient(135deg,color-mix(in srgb,var(--va-muted) 26%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 76%,var(--va-paper)))}
.va-fr-thumbart{position:absolute;left:7%;bottom:0;width:30%;height:62%;border-radius:50% 50% 0 0;background:color-mix(in srgb,var(--va-accent) 34%,var(--va-paper))}
.va-fr-thumbart::after{content:"";position:absolute;left:56%;bottom:42%;width:9px;height:9px;border-radius:50%;background:color-mix(in srgb,var(--va-accent) 55%,var(--va-paper))}
.va-fr-stripitem[data-current="true"] .va-fr-thumb{border-color:var(--va-accent);box-shadow:inset 0 0 0 1px var(--va-accent)}
.va-fr-stripitem[data-strip-state="passed"] .va-fr-thumb{border-color:color-mix(in srgb,var(--va-secondary) 62%,var(--va-paper))}
.va-fr-stripitem[data-strip-state="issue"] .va-fr-thumb{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-fr-stripitem[data-strip-state="pending"] .va-fr-thumb{border-style:dashed;background:transparent}
.va-fr-strip-title{display:flex;align-items:center;gap:4px;min-width:0;color:var(--va-muted);font-size:10px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden}
.va-fr-strip-title .va-icon{flex:none;display:block}
.va-fr-strip-title span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-fr-stripitem[data-current="true"] .va-fr-strip-title{color:var(--va-ink)}
.va-fr-stripitem[data-strip-state="issue"] .va-fr-strip-title{color:var(--va-accent)}
.va-fr-stripitem[data-strip-state="passed"] .va-fr-strip-title{color:var(--va-secondary)}
.va-fr-foot{display:flex;flex:none;align-items:center;justify-content:space-between;gap:10px;min-height:20px;max-height:20px;min-width:0;color:var(--va-muted);font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden}
.va-fr-caption{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-fr-caption b{color:var(--va-ink);font-weight:700}
.va-fr-legend{flex:none;display:inline-flex;align-items:center;gap:4px}
.va-fr-legend i.flag{display:inline-block;width:0;height:8px;border-left:6px solid var(--va-accent);border-top:3px solid transparent;border-bottom:3px solid transparent;vertical-align:-1px}
.va-fr-legend i.check{display:inline-block;width:5px;height:9px;border-right:1.5px solid var(--va-secondary);border-bottom:1.5px solid var(--va-secondary);transform:rotate(45deg);vertical-align:-2px}
</style>`;

const floor3 = value => Math.floor(value * 1000) / 1000;
const easeOut = value => 1 - (1 - clamp(value)) ** 3;
const text = value => (value === undefined || value === null ? '' : String(value));
export function render(scene, context) {
  const source = scene && typeof scene === 'object' ? scene : {};
  const rawItems = Array.isArray(source.items) ? source.items.slice(0, 5) : [];
  if (!rawItems.length) return '';
  const n = rawItems.length;
  const items = rawItems.map(item => (item && typeof item === 'object' ? item : {}));
  const titles = items.map((item, index) => text(item.title).trim() || '帧 ' + (index + 1));
  const notes = items.map(item => text(item.text).trim());
  const statuses = items.map(item => ['ok', 'issue', 'fixed'].includes(item.status) ? item.status : 'ok');
  const duration = Number(source.duration);
  const D = Number.isFinite(duration) && duration > 0 ? duration : 10;
  const rawTime = Number(context && context.time);
  const time = clamp(Number.isFinite(rawTime) ? rawTime : 0, 0, D);
  const time3 = floor3(time);

  const markIndices = new Set();
  const markLabels = new Map();
  const rawMarks = Array.isArray(source.marks) ? source.marks : [];
  for (const mark of rawMarks) {
    let index = null;
    let label = '';
    if (mark !== null && typeof mark === 'object') {
      const rawIndex = Number(mark.index ?? mark.at ?? mark.frame);
      if (Number.isFinite(rawIndex)) index = Math.round(rawIndex);
      label = text(mark.label ?? mark.text).trim();
    } else {
      const rawIndex = Number(mark);
      if (Number.isFinite(rawIndex)) index = Math.round(rawIndex);
    }
    if (index === null || index < 0 || index >= n) continue;
    markIndices.add(index);
    if (label && !markLabels.has(index)) markLabels.set(index, label);
  }
  const initialIssue = items.map((item, index) => statuses[index] === 'issue' || statuses[index] === 'fixed' || markIndices.has(index));
  const issueIndices = initialIssue.map((flag, index) => (flag ? index : -1)).filter(index => index >= 0);
  const fixIndices = initialIssue.map((flag, index) => (flag && statuses[index] === 'fixed' ? index : -1)).filter(index => index >= 0);
  const openAtEnd = issueIndices.filter(index => statuses[index] !== 'fixed').length;

  const scanStart = D * .10;
  const scanEnd = D * .38;
  const scanStep = (scanEnd - scanStart) / n;
  const reviewStart = D * .42;
  const reviewEnd = D * .57;
  const flagStep = (reviewEnd - reviewStart) / Math.max(1, issueIndices.length);
  const fixStart = D * .61;
  const fixEnd = D * .81;
  const fixStep = (fixEnd - fixStart) / Math.max(1, fixIndices.length);
  const revealAt = index => scanStart + index * scanStep;
  const flagAt = index => reviewStart + Math.max(0, issueIndices.indexOf(index)) * flagStep;
  const fixAt = index => fixStart + Math.max(0, fixIndices.indexOf(index)) * fixStep;
  const schedule = (at, dur) => {
    const a = Math.max(0, Math.floor(Math.min(at, D) * 1000) / 1000);
    const d = Math.min(Math.floor(Math.max(dur, .001) * 1000) / 1000, Math.floor((D - a) * 1000) / 1000);
    if (a >= D || d <= 0) return null;
    if (typeof context?.cue !== 'function') return null;
    return context.cue({at: a, duration: d, preset: 'none'});
  };
  schedule(0, Math.min(.35, D * .04));
  for (let index = 0; index < n; index++) schedule(revealAt(index), Math.min(.28, scanStep * .7));
  for (const index of issueIndices) schedule(flagAt(index), Math.min(.25, flagStep * .8));
  for (const index of fixIndices) schedule(fixAt(index), Math.min(.25, fixStep * .8));

  const flaggedCount = issueIndices.filter(index => time >= flagAt(index)).length;
  const fixedCount = fixIndices.filter(index => time >= fixAt(index)).length;
  const revealedCount = items.filter((item, index) => time >= revealAt(index)).length;
  const openCount = Math.max(0, flaggedCount - fixedCount);
  const fixPhase = fixIndices.length > 0;
  let phase;
  if (time < scanStart) phase = 'preview';
  else if (time < reviewStart) phase = 'scanning';
  else if (issueIndices.length > 0 && time < (fixPhase ? fixStart : D * .61)) phase = 'review';
  else if (issueIndices.length === 0 && time < (fixPhase ? fixStart : reviewEnd)) phase = 'review';
  else if (fixPhase && time < fixEnd) phase = 'rerendering';
  else phase = openAtEnd > 0 ? 'open-issues' : 'passed';
  const rootState = phase === 'preview' ? 'pending'
    : phase === 'scanning' ? 'scanning'
      : phase === 'review' ? (flaggedCount > 0 ? 'issue' : 'review')
        : phase === 'rerendering' ? 'fixing'
          : phase;

  const stateOf = index => {
    if (time < revealAt(index)) return 'pending';
    if (!initialIssue[index]) return 'ok';
    if (statuses[index] === 'fixed' && time >= fixAt(index)) return 'passed';
    if (time >= flagAt(index)) return 'issue';
    return 'scanning';
  };

  const scanIndex = Math.min(n - 1, Math.floor(clamp((time - scanStart) / Math.max(.001, scanEnd - scanStart)) * n));
  let previewIndex;
  if (time < reviewStart) previewIndex = time < scanStart ? 0 : scanIndex;
  else if (time < (issueIndices.length ? fixStart : reviewEnd)) {
    const flaggedNow = issueIndices.filter(index => time >= flagAt(index));
    previewIndex = flaggedNow.length ? flaggedNow[flaggedNow.length - 1] : (issueIndices.length ? issueIndices[0] : 0);
  } else if (fixPhase && time < fixEnd) {
    const fixedNow = fixIndices.filter(index => time >= fixAt(index));
    previewIndex = fixedNow.length ? fixedNow[fixedNow.length - 1] : (issueIndices.length ? issueIndices[0] : 0);
  } else {
    previewIndex = fixIndices.length ? fixIndices[fixIndices.length - 1] : (issueIndices.length ? issueIndices[0] : 0);
  }
  previewIndex = Math.max(0, Math.min(n - 1, previewIndex));
  const previewState = stateOf(previewIndex);
  const previewItem = items[previewIndex];
  const previewTitle = titles[previewIndex];
  const previewText = notes[previewIndex];
  const previewMark = markLabels.get(previewIndex) || '';

  const phaseLabels = {
    preview: '预览', scanning: '扫描胶片', review: '审阅插旗', rerendering: '修改重渲', passed: '复核通过', 'open-issues': '仍有待处理'
  };
  const stateLabels = {
    pending: '检查中', scanning: '检查中', ok: '无问题', issue: '发现问题', passed: '重渲通过'
  };

  // ---- large preview (abstract, original artwork; no real screenshot) ----
  const sceneIndex = clamp(previewIndex, 0, n - 1);
  const sunX = 66 + ((sceneIndex * 74) % 230);
  const sunY = 62 + (sceneIndex % 2) * 8;
  const barHeights = [42, 68, 54, 80, 60].map((value, index) => value + ((sceneIndex + index) % 3 - 1) * 9);
  const bars = barHeights.map((height, index) => {
    const x = 28 + index * 27;
    return '<rect class="va-fr-bar" x="' + x + '" y="' + (196 - height) + '" width="15" height="' + height + '"></rect>';
  }).join('');
  const previewArt = '<svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true">' +
    '<rect class="va-fr-sky" x="0" y="0" width="360" height="200"></rect>' +
    '<circle class="va-fr-bloom" cx="' + sunX + '" cy="' + sunY + '" r="32"></circle>' +
    '<path class="va-fr-hill2" d="M0 150 C 60 122 116 132 174 150 C 232 168 286 132 360 140 L360 200 L0 200 Z"></path>' +
    '<path class="va-fr-hill1" d="M0 168 C 74 146 120 166 186 170 C 252 174 300 152 360 160 L360 200 L0 200 Z"></path>' +
    bars + '</svg>';

  const scanLeft = time >= scanStart && time < scanEnd
    ? 4 + 92 * clamp((time - scanStart) / Math.max(.001, scanEnd - scanStart))
    : 0;
  const scanLine = phase === 'preview' || phase === 'scanning'
    ? '<i class="va-fr-scan" style="left:' + round(scanLeft) + '%"></i>'
    : '';
  const fixProgress = clamp((time - fixStart) / Math.max(.001, fixEnd - fixStart));
  const sweep = phase === 'rerendering'
    ? '<i class="va-fr-sweep" style="left:' + round(4 + 92 * fixProgress) + '%"></i>'
    : '';
  let badgeLabel = stateLabels[previewState];
  if (phase === 'rerendering' && (previewState === 'issue' || previewState === 'scanning')) badgeLabel = '修改重渲中';
  const badgeMark = previewState === 'issue' ? '<i class="va-fr-flagmini"></i>'
    : previewState === 'passed' || previewState === 'ok' ? '<i class="va-fr-checkmini"></i>'
      : '<i class="va-fr-ringmini"></i>';

  const stripHtml = items.map((item, index) => {
    const state = stateOf(index);
    const progress = easeOut(clamp((time - revealAt(index)) / Math.max(.001, scanStep * .7)));
    const marker = state === 'issue' ? '<i class="va-fr-flag"></i>'
      : state === 'passed' || state === 'ok' ? '<i class="va-fr-check"></i>'
        : state === 'scanning' ? '<i class="va-fr-dot"></i>' : '';
    return '<div class="va-fr-stripitem" data-strip-index="' + index + '" data-strip-state="' + state + '" data-current="' + (index === previewIndex) +
      '" style="opacity:' + round(.16 + progress * .84) + ';transform:translateY(' + round((1 - progress) * 5) + 'px)">' +
      '<div class="va-fr-thumb" data-tone="' + (index % 4) + '"><i class="va-fr-thumbart"></i>' + marker + '</div>' +
      '<div class="va-fr-strip-title">' + itemIcon(item, {size: 12}) + '<span>' + esc(titles[index]) + '</span></div></div>';
  }).join('');

  const statsLabel = '已发现 ' + flaggedCount + ' 处问题，已修复 ' + fixedCount + ' 处，待处理 ' + openCount + ' 处';
  let caption;
  if (phase === 'preview') caption = '<b>预览</b>：大图显示当前帧，下方胶片按时刻逐格铺开。';
  else if (phase === 'scanning') caption = '<b>扫描胶片</b>：当前帧放大到预览区，审阅标记在对应时刻出现。';
  else if (phase === 'review') caption = '<b>审阅</b>：在问题时刻插旗，' + statsLabel + '。';
  else if (phase === 'rerendering') caption = '<b>修改重渲</b>：原位置逐格复核，' + statsLabel + '。';
  else if (phase === 'passed') caption = '<b>复核通过</b>：' + fixedCount + ' 处问题在同一格从插旗变为通过，待处理清零。';
  else caption = '<b>仍有待处理</b>：' + openCount + ' 处问题保留旗帜；' + fixedCount + ' 处已在原位置通过。';

  return css + '<div class="va-fr" data-filmstrip-phase="' + phase + '" data-strip-state="' + rootState +
    '" data-preview-index="' + previewIndex + '" data-preview-state="' + previewState +
    '" data-revealed-count="' + revealedCount + '" data-issue-count="' + flaggedCount + '" data-fixed-count="' + fixedCount +
    '" data-open-count="' + openCount + '" data-total-count="' + n + '" data-time="' + time3 +
    '" role="group" aria-label="预览、胶片与审阅标记联动">' +
    '<div class="va-fr-head"><span class="va-fr-eyebrow">FILMSTRIP REVIEW · 审阅联动</span><span class="va-fr-meta">' +
    n + ' 帧胶片 · 问题 ' + flaggedCount + ' · 已修复 ' + fixedCount + ' · 待处理 ' + openCount + '</span></div>' +
    '<div class="va-fr-main">' +
    '<div class="va-fr-screen" data-status="' + previewState + '">' + previewArt +
    '<span class="va-fr-tag">PREVIEW · t' + (previewIndex + 1) + ' / ' + n + '</span>' +
    '<span class="va-fr-badge" data-status="' + previewState + '">' + badgeMark + '<span>' + badgeLabel + '</span></span>' +
    '<span class="va-fr-name">' + esc(previewTitle) + '</span>' + scanLine + sweep + '</div>' +
    '<aside class="va-fr-report"><div class="va-fr-rephead"><span class="va-fr-eyebrow">REVIEW · 审阅报告</span><span class="va-fr-stage">' + phaseLabels[phase] + '</span></div>' +
    '<b class="va-fr-rtitle">' + itemIcon(previewItem, {size: 12}) + '<span>' + esc(previewTitle) + '</span></b>' +
    (previewMark ? '<span class="va-fr-mark">标记 · ' + esc(previewMark) + '</span>' : '') +
    (previewText ? '<p class="va-fr-rtext">' + esc(previewText) + '</p>' : '') +
    '<div class="va-fr-stats"><span class="va-fr-stat" data-kind="issue"><b>' + flaggedCount + '</b><small>问题</small></span>' +
    '<span class="va-fr-stat" data-kind="fixed"><b>' + fixedCount + '</b><small>已修复</small></span>' +
    '<span class="va-fr-stat" data-kind="open"><b>' + openCount + '</b><small>待处理</small></span></div>' +
    '</aside></div>' +
    '<div class="va-fr-strip" style="grid-template-columns:repeat(' + n + ',minmax(0,1fr))">' + stripHtml + '</div>' +
    '<div class="va-fr-foot"><span class="va-fr-caption">' + caption + '</span>' +
    '<span class="va-fr-legend"><i class="flag"></i>插旗<i class="check"></i>通过</span></div></div>';
}
