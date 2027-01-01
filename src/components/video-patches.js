import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// video-patches: 2–4 adjacent frames are stacked into a spatio-temporal volume,
// cut into a grid of patches, compressed into channel-wise latent strips and
// finally flattened into video tokens. Every visual state is a pure function
// of context.time; the four phase layers cross-fade inside a fixed 300px box.

const css = `<style>
.va-vp{display:flex;flex-direction:column;gap:7px;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 14px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;text-align:left;overflow:hidden}
.va-vp *{box-sizing:border-box}
.va-vp-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}
.va-vp-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em;white-space:nowrap}
.va-vp-meta{min-width:0;color:var(--va-muted);font:600 10.5px/1.2 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-vp-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;flex:none;min-width:0}
.va-vp-step{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:5px;align-items:baseline;min-width:0;padding:4px 8px 5px;border-top:2px solid color-mix(in srgb,var(--va-rule) 30%,var(--va-paper));background:color-mix(in srgb,var(--va-paper) 55%,transparent);color:var(--va-muted);overflow:hidden}
.va-vp-step[data-active="true"]{border-top-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper));color:var(--va-ink)}
.va-vp-step[data-done="true"]{border-top-color:var(--va-secondary)}
.va-vp-stepnum{color:var(--va-accent);font:700 9.5px/1.2 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-vp-step[data-done="true"] .va-vp-stepnum{color:var(--va-secondary)}
.va-vp-steplabel{min-width:0;color:inherit;font-size:11.5px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-vp-stepsub{grid-column:1 / -1;min-width:0;color:var(--va-muted);font:500 9.5px/1.25 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-vp-stepbar{grid-column:1 / -1;display:block;height:2px;margin-top:3px;background:color-mix(in srgb,var(--va-rule) 18%,var(--va-paper));overflow:hidden}
.va-vp-stepbar i{display:block;height:100%;background:var(--va-accent)}
.va-vp-step[data-done="true"] .va-vp-stepbar i{background:var(--va-secondary)}
.va-vp-view{position:relative;flex:1 1 auto;min-height:0;min-width:0;border:1px solid color-mix(in srgb,var(--va-rule) 34%,var(--va-paper));border-radius:5px;background:color-mix(in srgb,var(--va-paper) 72%,var(--va-soft));overflow:hidden}
.va-vp-layer{position:absolute;inset:0;display:grid;grid-template-columns:minmax(0,1fr) 208px;align-items:center;gap:22px;min-width:0;min-height:0;padding:9px 16px}
.va-vp-fwrap{display:flex;align-items:center;gap:12px;height:100%;min-width:0;min-height:0}
.va-vp-stackarea{position:relative;flex:1 1 auto;height:100%;min-width:0;min-height:0}
.va-vp-fstack{position:absolute;inset:0}
.va-vp-frame{position:absolute;width:33%;height:64%;border:1px solid color-mix(in srgb,var(--va-accent) 52%,var(--va-paper));border-radius:4px;background:var(--va-paper);box-shadow:0 2px 0 color-mix(in srgb,var(--va-rule) 22%,transparent);overflow:hidden}
.va-vp-frame-art{position:absolute;inset:0;display:block;background:linear-gradient(150deg,color-mix(in srgb,var(--va-soft) 88%,var(--va-paper)),color-mix(in srgb,var(--va-paper) 76%,var(--va-soft)))}
.va-vp-frame[data-tone="1"] .va-vp-frame-art{background:linear-gradient(150deg,color-mix(in srgb,var(--va-accent) 18%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 82%,var(--va-paper)))}
.va-vp-frame[data-tone="2"] .va-vp-frame-art{background:linear-gradient(150deg,color-mix(in srgb,var(--va-highlight,var(--va-accent)) 34%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 76%,var(--va-paper)))}
.va-vp-frame[data-tone="3"] .va-vp-frame-art{background:linear-gradient(150deg,color-mix(in srgb,var(--va-muted) 26%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 80%,var(--va-paper)))}
.va-vp-frame-art::before{content:"";position:absolute;left:-8%;right:-8%;bottom:16%;height:30%;border-top:1px solid color-mix(in srgb,var(--va-accent) 45%,var(--va-paper));background:color-mix(in srgb,var(--va-accent) 12%,transparent)}
.va-vp-orb{position:absolute;top:18%;display:block;width:22%;aspect-ratio:1;border-radius:50%;background:var(--va-accent);opacity:.78}
.va-vp-flabel{position:absolute;left:4px;bottom:4px;max-width:calc(100% - 8px);padding:1px 4px;border-radius:2px;background:color-mix(in srgb,var(--va-paper) 88%,transparent);color:var(--va-ink);font:650 9.5px/1.25 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-vp-arrow{flex:none;color:var(--va-accent);font:700 20px/1 system-ui,sans-serif;opacity:.8}
.va-vp-volume{flex:none;width:156px;min-width:0;text-align:center}
.va-vp-volume svg{display:block;width:100%;height:92px}
.va-vp-vface{fill:color-mix(in srgb,var(--va-soft) 62%,var(--va-paper));stroke:var(--va-accent);stroke-width:1.1}
.va-vp-vtop{fill:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 40%,var(--va-paper));stroke:var(--va-accent);stroke-width:1.1}
.va-vp-vside{fill:color-mix(in srgb,var(--va-accent) 20%,var(--va-paper));stroke:var(--va-accent);stroke-width:1.1}
.va-vp-vgrid{fill:none;stroke:color-mix(in srgb,var(--va-accent) 48%,var(--va-paper));stroke-width:.75}
.va-vp-volcap{display:block;margin-top:2px;color:var(--va-muted);font:600 10px/1.3 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace}
.va-vp-gridwrap{min-width:0;min-height:0;height:100%;display:flex;align-items:center;justify-content:center}
.va-vp-grid{display:grid;gap:3px;width:auto;height:88%;max-width:100%}
.va-vp-patch{position:relative;display:block;min-width:0;min-height:0;border-radius:2px;overflow:hidden;background:var(--va-paper)}
.va-vp-patch b{position:absolute;left:3px;top:2px;color:color-mix(in srgb,var(--va-ink) 58%,var(--va-paper));font:650 7.5px/1.15 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-vp-patch[data-tone="0"]{background:linear-gradient(135deg,color-mix(in srgb,var(--va-accent) 24%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 66%,var(--va-paper)))}
.va-vp-patch[data-tone="1"]{background:linear-gradient(135deg,color-mix(in srgb,var(--va-highlight,var(--va-accent)) 46%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 58%,var(--va-paper)))}
.va-vp-patch[data-tone="2"]{background:linear-gradient(135deg,color-mix(in srgb,var(--va-secondary) 30%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 68%,var(--va-paper)))}
.va-vp-patch[data-tone="3"]{background:linear-gradient(135deg,color-mix(in srgb,var(--va-muted) 32%,var(--va-paper)),color-mix(in srgb,var(--va-soft) 76%,var(--va-paper)))}
.va-vp-patch[data-active="true"]{box-shadow:inset 0 0 0 2px var(--va-accent)}
.va-vp-latent{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;min-height:0;border:1px solid color-mix(in srgb,var(--va-rule) 30%,var(--va-paper));border-radius:2px;background:color-mix(in srgb,var(--va-paper) 62%,transparent);overflow:hidden}
.va-vp-latent[data-active="true"]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 7%,var(--va-paper))}
.va-vp-latbars{display:flex;align-items:center;justify-content:center;gap:2px;width:78%;height:52%;transform-origin:center}
.va-vp-latbars i{display:block;flex:1 1 0;min-width:1px;max-width:14px;border-radius:1px;background:var(--va-accent)}
.va-vp-latbars i[data-channel="1"]{background:var(--va-secondary)}
.va-vp-latbars i[data-channel="2"]{background:var(--va-highlight,var(--va-accent));opacity:.85}
.va-vp-latbars i[data-channel="3"]{background:var(--va-muted)}
.va-vp-latent b{position:absolute;left:3px;bottom:2px;color:var(--va-muted);font:600 7.5px/1.15 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-vp-tokensarea{min-width:0;min-height:0;height:100%;display:flex;align-items:center}
.va-vp-tokens{display:grid;gap:4px;width:100%;align-content:center}
.va-vp-token{position:relative;display:flex;align-items:center;gap:4px;min-width:0;padding:4px 6px 4px 7px;border-left:3px solid var(--va-accent);border-radius:0 3px 3px 0;background:color-mix(in srgb,var(--va-paper) 82%,var(--va-soft));color:var(--va-ink);font:650 10px/1.2 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;white-space:nowrap;overflow:hidden}
.va-vp-token[data-tone="1"]{border-left-color:var(--va-secondary)}
.va-vp-token[data-tone="2"]{border-left-color:var(--va-highlight,var(--va-accent))}
.va-vp-token[data-tone="3"]{border-left-color:var(--va-muted)}
.va-vp-token i{display:flex;gap:1px;flex:none}
.va-vp-token i em{display:block;width:2px;height:9px;border-radius:1px;background:color-mix(in srgb,var(--va-accent) 60%,var(--va-paper))}
.va-vp-token b{min-width:0;font-weight:650;overflow:hidden;text-overflow:ellipsis}
.va-vp-token[data-active="true"]{background:color-mix(in srgb,var(--va-accent) 12%,var(--va-paper));box-shadow:inset 0 0 0 1px var(--va-accent)}
.va-vp-side{min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:3px;padding-left:16px;border-left:1px solid color-mix(in srgb,var(--va-rule) 32%,var(--va-paper))}
.va-vp-sideeyebrow{color:var(--va-accent);font-size:10px;font-weight:750;letter-spacing:.08em}
.va-vp-sidebig{color:var(--va-ink);font:750 25px/1.05 Georgia,"Noto Serif CJK SC",serif;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-vp-sidecap{color:var(--va-ink);font-size:12px;font-weight:700;line-height:1.3}
.va-vp-sidep{margin:1px 0 0;color:var(--va-muted);font-size:10.5px;font-weight:400;line-height:1.38;overflow-wrap:anywhere}
.va-vp-foot{display:flex;flex:none;align-items:center;gap:6px;min-height:22px;max-height:22px;min-width:0;overflow:hidden}
.va-vp-item{display:inline-flex;align-items:baseline;gap:4px;min-width:0;padding:3px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 36%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-paper) 70%,transparent);white-space:nowrap;overflow:hidden}
.va-vp-item .va-icon{flex:none;display:block;align-self:center}
.va-vp-item b{flex:none;color:var(--va-ink);font-size:10.5px;font-weight:700;line-height:1.25}
.va-vp-item small{min-width:0;color:var(--va-muted);font-size:10px;font-weight:400;line-height:1.25;overflow:hidden;text-overflow:ellipsis}
.va-vp-itemsmore{flex:none;margin-left:auto;color:var(--va-muted);font-size:10px;white-space:nowrap}
.va-vp-empty{color:var(--va-muted);font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
</style>`;

const floor3 = value => Math.floor(value * 1000) / 1000;
const easeOut = value => 1 - (1 - clamp(value)) ** 3;
const text = value => (value === undefined || value === null ? '' : String(value));
const integer = (value, fallback, min, max) => {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? Math.round(clamp(number, min, max)) : fallback;
};

export function render(scene, context) {
  const source = scene && typeof scene === 'object' ? scene : {};
  const items = Array.isArray(source.items) ? source.items : [];
  const rawFrames = Array.isArray(source.frames) ? source.frames : [];
  const frameLabels = Array.from({length: rawFrames.length ? Math.min(rawFrames.length, 4) : 3}, (_, index) => text(rawFrames[index]).trim() || 't' + index);
  const frameCount = frameLabels.length;
  const cols = integer(source.gridCols, 4, 2, 6);
  const rows = integer(source.gridRows, 4, 2, 6);
  const channels = integer(source.channels, 3, 1, 8);
  const patchCount = cols * rows;
  const tokenCount = integer(source.tokens, patchCount, 1, 64);
  const duration = Number(source.duration);
  const D = Number.isFinite(duration) && duration > 0 ? duration : 10;
  const rawTime = Number(context && context.time);
  const time = clamp(Number.isFinite(rawTime) ? rawTime : 0, 0, D);
  const time3 = floor3(time);
  const transition = Math.min(.55, Math.max(.08, D * .055));

  const atFrames = 0;
  const atBlocks = D * .26;
  const atLatents = D * .52;
  const atTokens = D * .76;
  const schedule = (at, dur) => {
    const a = Math.max(0, Math.floor(Math.min(at, D) * 1000) / 1000);
    const d = Math.min(Math.floor(Math.max(dur, .001) * 1000) / 1000, Math.floor((D - a) * 1000) / 1000);
    if (a >= D || d <= 0) return null;
    if (typeof context?.cue !== 'function') return null;
    return context.cue({at: a, duration: d, preset: 'none'});
  };
  schedule(atFrames, transition);
  schedule(atBlocks, transition);
  schedule(atLatents, transition);
  schedule(atTokens, transition);

  const phase = time < atBlocks ? 'frames' : time < atLatents ? 'blocks' : time < atTokens ? 'latents' : 'tokens';
  const fadeOut = (boundary) => time <= boundary ? 1 : 1 - clamp((time - boundary) / transition);
  const layerOpacity = {
    frames: fadeOut(atBlocks),
    blocks: Math.min(clamp((time - atBlocks) / transition), fadeOut(atLatents)),
    latents: Math.min(clamp((time - atLatents) / transition), fadeOut(atTokens)),
    tokens: clamp((time - atTokens) / transition)
  };
  const phaseProgress = (start, end) => clamp((time - start) / Math.max(.001, end - start));
  const pFrames = easeOut(phaseProgress(atFrames, atBlocks));
  const pBlocks = easeOut(phaseProgress(atBlocks, atLatents));
  const pLatents = easeOut(phaseProgress(atLatents, atTokens));
  const pTokens = easeOut(phaseProgress(atTokens, D));
  const stageProgress = [phaseProgress(atFrames, atBlocks), phaseProgress(atBlocks, atLatents), phaseProgress(atLatents, atTokens), phaseProgress(atTokens, D)];
  const activePatch = phase === 'blocks'
    ? Math.min(patchCount - 1, Math.floor(pBlocks * patchCount))
    : phase === 'latents'
      ? Math.min(patchCount - 1, Math.floor(pLatents * patchCount))
      : phase === 'tokens'
        ? Math.min(tokenCount - 1, Math.floor(pTokens * tokenCount))
        : 0;

  const stages = [
    {key: 'frames', label: '叠帧', sub: frameCount + ' 帧 → 时空体'},
    {key: 'blocks', label: '切块', sub: cols + '×' + rows + '=' + patchCount + ' 块'},
    {key: 'latents', label: '潜变量', sub: '每块 C=' + channels + ' 条'},
    {key: 'tokens', label: '重排', sub: tokenCount + ' 个视频 token'}
  ];
  const stepper = stages.map((stage, index) => {
    const boundary = [atFrames, atBlocks, atLatents, atTokens][index];
    const nextBoundary = [atBlocks, atLatents, atTokens, D][index];
    const done = time >= nextBoundary;
    return '<div class="va-vp-step" data-stage="' + stage.key + '" data-active="' + (phase === stage.key) + '" data-done="' + done + '">' +
      '<span class="va-vp-stepnum">0' + (index + 1) + '</span><span class="va-vp-steplabel">' + stage.label + '</span>' +
      '<span class="va-vp-stepsub">' + stage.sub + '</span>' +
      '<span class="va-vp-stepbar"><i style="width:' + round(clamp(stageProgress[index]) * 100) + '%"></i></span></div>';
  }).join('');

  const frameCards = frameLabels.map((label, index) => {
    const spreadX = 2 + (frameCount === 1 ? 30 : index * (64 / (frameCount - 1)));
    const stackedX = 24 + index * 3.4;
    const left = spreadX + (stackedX - spreadX) * pFrames;
    const top = (15 + (index % 2) * 5) + ((7 + index * 5.2) - (15 + (index % 2) * 5)) * pFrames;
    const rotation = (index - (frameCount - 1) / 2) * (2.4 - pFrames * .9);
    const orb = 16 + ((index * 37) % 58);
    return '<span class="va-vp-frame" data-tone="' + (index % 4) + '" data-frame-index="' + index + '" data-label="' + esc(label) + '" style="left:' + round(left) + '%;top:' + round(top) + '%;z-index:' + (index + 1) + ';transform:rotate(' + round(rotation) + 'deg)">' +
      '<span class="va-vp-frame-art"><i class="va-vp-orb" style="left:' + round(orb) + '%"></i></span><b class="va-vp-flabel">' + esc(label) + '</b></span>';
  }).join('');

  const volume = '<span class="va-vp-volume">' +
    '<svg viewBox="0 0 180 120" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true">' +
    '<polygon class="va-vp-vtop" points="44,30 64,14 152,14 132,30"></polygon>' +
    '<polygon class="va-vp-vside" points="132,30 152,14 152,84 132,100"></polygon>' +
    '<rect class="va-vp-vface" x="24" y="30" width="108" height="70"></rect>' +
    '<path class="va-vp-vgrid" d="M51,30V100 M78,30V100 M105,30V100 M24,47.5H132 M24,65H132 M24,82.5H132"></path>' +
    '</svg><span class="va-vp-volcap">T × H × W 时空体</span></span>';

  const patches = Array.from({length: patchCount}, (_, index) => {
    const reveal = clamp((pBlocks * 1.7 - index / patchCount) / .36);
    return '<span class="va-vp-patch" data-patch-index="' + index + '" data-tone="' + (index % 4) + '" data-active="' + (phase === 'blocks' && index === activePatch) + '" style="opacity:' + round(.15 + reveal * .85) + ';transform:scale(' + round(.68 + reveal * .32) + ')">' +
      '<b>' + String(index).padStart(2, '0') + '</b></span>';
  }).join('');

  const latents = Array.from({length: patchCount}, (_, index) => {
    const reveal = clamp((pLatents * 1.7 - index / patchCount) / .36);
    const compress = easeOut(clamp((pLatents - .1) / .9));
    const bars = Array.from({length: channels}, (_, channel) => {
      const height = [62, 88, 74, 54][(index + channel) % 4];
      return '<i data-channel="' + channel + '" style="height:' + height + '%"></i>';
    }).join('');
    return '<span class="va-vp-latent" data-patch-index="' + index + '" data-active="' + (phase === 'latents' && index === activePatch) + '" style="opacity:' + round(.2 + reveal * .8) + '">' +
      '<span class="va-vp-latbars" style="transform:scaleX(' + round(1 - compress * .8) + ')">' + bars + '</span>' +
      '<b>P' + String(index).padStart(2, '0') + '</b></span>';
  }).join('');

  const tokenCols = Math.max(2, Math.min(12, Math.ceil(Math.sqrt(tokenCount * 2.2))));
  const tokens = Array.from({length: tokenCount}, (_, index) => {
    const reveal = clamp((pTokens * 1.7 - index / tokenCount) / .32);
    const channelBars = Array.from({length: Math.min(4, channels)}, () => '<em></em>').join('');
    return '<span class="va-vp-token" data-token-index="' + index + '" data-tone="' + (index % 4) + '" data-active="' + (phase === 'tokens' && index === activePatch) + '" style="opacity:' + round(.1 + reveal * .9) + ';transform:translateX(' + round((1 - reveal) * 26) + 'px)">' +
      '<i aria-hidden="true">' + channelBars + '</i><b>T' + String(index).padStart(2, '0') + '</b></span>';
  }).join('');

  const layers = [
    {
      key: 'frames',
      body: '<div class="va-vp-fwrap"><div class="va-vp-stackarea"><div class="va-vp-fstack">' + frameCards + '</div></div>' +
        '<span class="va-vp-arrow" aria-hidden="true">→</span>' + volume + '</div>' +
        '<aside class="va-vp-side"><span class="va-vp-sideeyebrow">STAGE 01</span><b class="va-vp-sidebig">T×H×W</b>' +
        '<span class="va-vp-sidecap">相邻帧叠成时空体</span><p class="va-vp-sidep">同一空间位置沿时间轴对齐，块内同时保留时间与空间信息。</p></aside>'
    },
    {
      key: 'blocks',
      body: '<div class="va-vp-gridwrap"><div class="va-vp-grid" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr));aspect-ratio:' + cols + ' / ' + rows + '">' + patches + '</div></div>' +
        '<aside class="va-vp-side"><span class="va-vp-sideeyebrow">STAGE 02</span><b class="va-vp-sidebig">' + cols + '×' + rows + '</b>' +
        '<span class="va-vp-sidecap">切开时空网格</span><p class="va-vp-sidep">每块覆盖固定的帧组与空间范围，之后仍能回查它来自哪一帧、哪一块。</p></aside>'
    },
    {
      key: 'latents',
      body: '<div class="va-vp-gridwrap"><div class="va-vp-grid" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr));aspect-ratio:' + cols + ' / ' + rows + '">' + latents + '</div></div>' +
        '<aside class="va-vp-side"><span class="va-vp-sideeyebrow">STAGE 03</span><b class="va-vp-sidebig">C = ' + channels + '</b>' +
        '<span class="va-vp-sidecap">每块压成潜变量条</span><p class="va-vp-sidep">一块网格缩成一组短向量，通道数不变；色条越窄，表示压缩越深。</p></aside>'
    },
    {
      key: 'tokens',
      body: '<div class="va-vp-tokensarea"><div class="va-vp-tokens" style="grid-template-columns:repeat(' + tokenCols + ',minmax(0,1fr))">' + tokens + '</div></div>' +
        '<aside class="va-vp-side"><span class="va-vp-sideeyebrow">STAGE 04</span><b class="va-vp-sidebig">' + tokenCount + ' tokens</b>' +
        '<span class="va-vp-sidecap">重排成一维 token 序列</span><p class="va-vp-sidep">把潜变量条按时间、空间、通道展平，送入后续模型。</p></aside>'
    }
  ];
  const layerHtml = layers.map(layer => '<div class="va-vp-layer" data-vp-layer="' + layer.key + '" style="opacity:' + round(clamp(layerOpacity[layer.key])) + '">' + layer.body + '</div>').join('');

  const shownItems = items.slice(0, 3);
  const itemHtml = shownItems.length
    ? shownItems.map((item, index) => {
      const entry = item && typeof item === 'object' ? item : {};
      const label = text(entry.title).trim() || '项 ' + (index + 1);
      const note = text(entry.text).trim();
      return '<span class="va-vp-item" data-item-index="' + index + '">' + itemIcon(entry, {size: 12}) + '<b>' + esc(label) + '</b>' +
        (note ? '<small>' + esc(note) + '</small>' : '') + '</span>';
    }).join('') + (items.length > shownItems.length ? '<span class="va-vp-itemsmore">+' + (items.length - shownItems.length) + '</span>' : '')
    : '<span class="va-vp-empty">帧 → 网格块 → 潜变量条 → 视频 token，来源位置一路保留。</span>';

  return css + '<div class="va-vp" data-video-patches-phase="' + phase + '" data-patch-index="' + activePatch +
    '" data-frame-count="' + frameCount + '" data-grid-cols="' + cols + '" data-grid-rows="' + rows +
    '" data-channels="' + channels + '" data-token-count="' + tokenCount + '" data-time="' + time3 +
    '" role="group" aria-label="视频时空分块与潜变量转换">' +
    '<div class="va-vp-head"><span class="va-vp-eyebrow">VIDEO PATCHES · 时空分块</span><span class="va-vp-meta">' +
    frameCount + ' 帧 · ' + cols + '×' + rows + ' 网格 · C=' + channels + ' · ' + tokenCount + ' token</span></div>' +
    '<div class="va-vp-steps">' + stepper + '</div>' +
    '<div class="va-vp-view">' + layerHtml + '</div>' +
    '<div class="va-vp-foot">' + itemHtml + '</div></div>';
}
