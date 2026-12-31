import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';

// Scene-relative timing (fractions of duration). All visual state is derived from
// context.time so frame seeking stays deterministic.
const BEFORE_END = .2;
const AFTER_START = .64;
const REGION_START = .68;
const REGION_STEP = .08;
const REGION_DURATION = .08;

const DIRECTIONS = Object.freeze(['left-to-right', 'right-to-left']);
const IMAGE_DATA_URL = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i;
const SINGLE_LINE = /^[^\r\n\u2028\u2029]+$/;

const css = `<style>
.va-transform,.va-transform *{box-sizing:border-box}
.va-transform{display:grid;grid-template-columns:minmax(0,1.64fr) minmax(0,1fr);gap:22px;align-items:stretch;min-width:0;color:var(--va-ink);font:14px/1.4 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif}
.va-transform .va-transform-viewport{position:relative;display:block;width:100%;aspect-ratio:16/9;margin:0;overflow:hidden;border:1px solid var(--va-rule);border-radius:5px;background:var(--va-soft);isolation:isolate}
.va-transform .va-transform-image{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:fill;user-select:none}
.va-transform .va-transform-after-wrap{position:absolute;inset:0;overflow:hidden}
.va-transform .va-transform-boundary{position:absolute;z-index:3;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--va-accent);box-shadow:0 0 0 1px var(--va-paper);pointer-events:none}
.va-transform .va-transform-boundary span{position:absolute;top:50%;left:50%;display:block;width:22px;height:22px;border:2px solid var(--va-accent);border-radius:50%;background:var(--va-paper);box-shadow:0 2px 0 color-mix(in srgb,var(--va-rule) 75%,transparent);transform:translate(-50%,-50%)}
.va-transform .va-transform-boundary span::before{content:"";position:absolute;top:50%;left:50%;width:6px;height:6px;border-top:1.5px solid var(--va-accent);border-right:1.5px solid var(--va-accent);transform:translate(-65%,-50%) rotate(45deg)}
.va-transform[data-wipe-direction=right-to-left] .va-transform-boundary span::before{transform:translate(-35%,-50%) rotate(-135deg)}
.va-transform .va-transform-regions{position:absolute;z-index:4;inset:0;pointer-events:none}
.va-transform .va-transform-region{position:absolute;border:2px solid var(--va-accent);border-radius:2px;background:color-mix(in srgb,var(--va-accent) 9%,transparent);box-shadow:0 0 0 1px var(--va-paper),0 0 0 3px color-mix(in srgb,var(--va-accent) 36%,transparent)}
.va-transform .va-transform-region-tag{position:absolute;display:block;max-width:100%;padding:3px 7px;border-radius:2px;background:var(--va-accent);color:var(--va-paper);font:650 11px/1.2 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;box-shadow:0 2px 0 color-mix(in srgb,var(--va-ink) 16%,transparent)}
.va-transform .va-transform-region-tag[data-align=left]{left:0}
.va-transform .va-transform-region-tag[data-align=right]{right:0}
.va-transform .va-transform-region-tag[data-place=inside]{top:4px}
.va-transform .va-transform-region-tag[data-place=above]{top:-4px;transform:translateY(-100%)}
.va-transform .va-transform-badge{position:absolute;z-index:5;top:10px;display:flex;align-items:center;gap:6px;max-width:calc(50% - 17px);padding:4px 8px;border:1px solid var(--va-rule);border-radius:3px;background:color-mix(in srgb,var(--va-paper) 90%,transparent);color:var(--va-muted);font:650 12px/1.2 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif;letter-spacing:.04em}
.va-transform .va-transform-badge-before{left:10px}
.va-transform .va-transform-badge-after{right:10px}
.va-transform .va-transform-badge i{flex:none;width:6px;height:6px;border-radius:50%;background:currentColor}
.va-transform .va-transform-badge span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-transform .va-transform-badge[data-state=active]{border-color:var(--va-accent);background:var(--va-accent);color:var(--va-paper)}
.va-transform .va-transform-rail{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0;padding:12px 14px;border:1px solid var(--va-rule);border-top:3px solid var(--va-accent);border-radius:5px;background:var(--va-soft);overflow:hidden}
.va-transform .va-transform-railhead{display:flex;align-items:center;justify-content:space-between;gap:10px}
.va-transform .va-transform-eyebrow{color:var(--va-muted);font:650 11px/1.2 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif;letter-spacing:.12em}
.va-transform .va-transform-percent{color:var(--va-accent);font:750 21px/1 Georgia,serif;font-variant-numeric:tabular-nums}
.va-transform .va-transform-meter{flex:none;height:5px;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 22%,var(--va-soft));overflow:hidden}
.va-transform .va-transform-meter i{display:block;height:100%;background:var(--va-accent)}
.va-transform .va-transform-stages{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:6px;align-items:center;color:var(--va-muted);font:600 11px/1.25 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif;white-space:nowrap}
.va-transform .va-transform-stages span{min-width:0;padding-top:5px;border-top:2px solid var(--va-rule);overflow:hidden;text-overflow:ellipsis}
.va-transform .va-transform-stages span:last-child{text-align:right}
.va-transform .va-transform-stages span[data-state=done]{color:var(--va-ink);border-top-color:var(--va-muted)}
.va-transform .va-transform-stages span[data-state=active]{color:var(--va-accent);border-top-color:var(--va-accent)}
.va-transform .va-transform-copy{display:grid;gap:3px;min-width:0}
.va-transform .va-transform-kicker{color:var(--va-accent);font:700 11px/1.2 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif;letter-spacing:.08em}
.va-transform .va-transform-copy h5{margin:0;color:var(--va-ink);font:700 19px/1.24 "Noto Serif CJK SC","Songti SC",Georgia,serif;overflow-wrap:anywhere}
.va-transform .va-transform-copy p{margin:0;color:var(--va-muted);font:400 12.5px/1.45 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif;overflow-wrap:anywhere}
.va-transform .va-transform-legend{display:grid;gap:5px;min-width:0;margin-top:auto;padding-top:8px;border-top:1px solid color-mix(in srgb,var(--va-rule) 42%,transparent)}
.va-transform .va-transform-legend-head{display:flex;align-items:center;justify-content:space-between;gap:8px;color:var(--va-muted);font:650 11px/1.2 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif;letter-spacing:.05em}
.va-transform .va-transform-legend-head span:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}
.va-transform .va-transform-legend-note{margin:0;color:var(--va-muted);font:400 12px/1.4 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif;overflow-wrap:anywhere}
.va-transform .va-transform-legend-list{display:grid;gap:4px;min-width:0;margin:0;padding:0;list-style:none}
.va-transform .va-transform-legend-item{display:flex;align-items:center;gap:7px;min-width:0;padding:4px 7px;border-left:2px solid var(--va-rule);background:color-mix(in srgb,var(--va-paper) 46%,transparent);color:var(--va-muted);font:550 12px/1.25 "Noto Sans CJK SC","PingFang SC",system-ui,sans-serif}
.va-transform .va-transform-legend-item i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--va-rule)}
.va-transform .va-transform-legend-item span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-transform .va-transform-legend-item[data-state=active],.va-transform .va-transform-legend-item[data-state=shown]{border-left-color:var(--va-accent);background:var(--va-paper);color:var(--va-ink)}
.va-transform .va-transform-legend-item[data-state=active] i,.va-transform .va-transform-legend-item[data-state=shown] i{background:var(--va-accent)}
.va-transform .va-transform-legend-item[data-state=active]{font-weight:700}
</style>`;

const clamp01 = value => Math.max(0, Math.min(1, value));
const round3 = value => Math.round(value * 1000) / 1000;
const percent = value => round3(value * 100);
const smoothstep = value => {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
};
const charCount = value => [...value].length;
const fail = message => {
  throw new Error('frame-transform: ' + message);
};

function validateText(value, path, max, {required = true} = {}) {
  if (value === undefined && !required) return;
  if (typeof value !== 'string' || !value.trim() || charCount(value) > max || !SINGLE_LINE.test(value)) {
    fail(path + ' must be one line of ' + (required ? '1' : '0') + '–' + max + ' characters');
  }
}

function validateFocusRegions(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length < 1 || value.length > 3) {
    fail('focusRegions must contain 1–3 entries when provided');
  }
  return value.map((region, index) => {
    const at = 'focusRegions[' + index + ']';
    if (!region || typeof region !== 'object' || Array.isArray(region)) fail(at + ' must be an object');
    for (const key of ['x', 'y', 'w', 'h']) {
      if (typeof region[key] !== 'number' || !Number.isFinite(region[key])) {
        fail(at + '.' + key + ' must be a finite number');
      }
    }
    if (region.x < 0 || region.x > 1) fail(at + '.x must be from 0 to 1');
    if (region.y < 0 || region.y > 1) fail(at + '.y must be from 0 to 1');
    if (region.w <= .01 || region.w > 1) fail(at + '.w must be greater than 0.01 and at most 1');
    if (region.h <= .01 || region.h > 1) fail(at + '.h must be greater than 0.01 and at most 1');
    if (region.x + region.w > 1 + 1e-9 || region.y + region.h > 1 + 1e-9) {
      fail(at + ' must satisfy x + w <= 1 and y + h <= 1');
    }
    if (typeof region.label !== 'string' || !region.label.trim() || charCount(region.label) > 14 || !SINGLE_LINE.test(region.label)) {
      fail(at + '.label must be one line of 1–14 characters');
    }
    return {x: region.x, y: region.y, w: region.w, h: region.h, label: region.label};
  });
}

function validateScene(scene) {
  if (!scene || typeof scene !== 'object' || Array.isArray(scene)) fail('scene must be an object');
  if (typeof scene.duration !== 'number' || !Number.isFinite(scene.duration) || scene.duration < 2 || scene.duration > 60) {
    fail('duration must be 2–60 seconds');
  }
  if (!Array.isArray(scene.items) || scene.items.length !== 2) fail('items must contain exactly 2 entries');
  scene.items.forEach((item, index) => {
    const at = 'items[' + index + ']';
    if (!item || typeof item !== 'object' || Array.isArray(item)) fail(at + ' must be an object');
    validateText(item.title, at + '.title', 16);
    validateText(item.alt, at + '.alt', 50);
    if (typeof item.image !== 'string' || !IMAGE_DATA_URL.test(item.image)) {
      fail(at + '.image must be an offline raster data URL (data:image/png|jpeg|webp|gif;base64,...)');
    }
  });
  const direction = scene.wipeDirection === undefined ? 'left-to-right' : scene.wipeDirection;
  if (!DIRECTIONS.includes(direction)) fail("wipeDirection must be 'left-to-right' or 'right-to-left'");
  return {
    items: scene.items,
    duration: scene.duration,
    direction,
    regions: validateFocusRegions(scene.focusRegions)
  };
}

function regionStart(duration, index) {
  return round3(duration * (REGION_START + REGION_STEP * index));
}

export function render(scene, context) {
  const {items, duration, direction, regions} = validateScene(scene);
  if (!context || typeof context.cue !== 'function' || typeof context.time !== 'number' || !Number.isFinite(context.time)) {
    fail('context must provide cue() and a finite time');
  }
  const [before, after] = items;
  const time = Math.max(0, Math.min(duration, context.time));
  const beforeEnd = round3(duration * BEFORE_END);
  const afterStart = round3(duration * AFTER_START);
  const phase = time < beforeEnd ? 'before' : time < afterStart ? 'wipe' : 'after';
  const rawProgress = phase === 'before' ? 0 : phase === 'after' ? 1 : (time - beforeEnd) / (afterStart - beforeEnd);
  const reveal = smoothstep(rawProgress);
  const timeProgress = time / duration;
  const shownRegions = regions.map((region, index) => {
    const start = regionStart(duration, index);
    const local = clamp01((time - start) / (duration * REGION_DURATION));
    return {...region, index, local, alpha: smoothstep(local), visible: time > start};
  });
  const visibleRegions = shownRegions.filter(region => region.visible);

  // Register stable, in-range cues for timelines and host animation adapters.
  context.cue({at: 0, duration: round3(Math.min(.4, duration * BEFORE_END)), preset: 'none'});
  context.cue({at: beforeEnd, duration: round3(afterStart - beforeEnd), preset: 'none'});
  context.cue({at: afterStart, duration: round3(Math.min(.4, duration * (1 - AFTER_START))), preset: 'none'});
  regions.forEach((_, index) => {
    const at = regionStart(duration, index);
    context.cue({at, duration: round3(Math.min(.4, duration * REGION_DURATION)), preset: 'none'});
  });

  const hiddenPercent = percent(1 - reveal);
  const clip = direction === 'right-to-left'
    ? 'inset(0 0 0 ' + hiddenPercent + '%)'
    : 'inset(0 ' + hiddenPercent + '% 0 0)';
  const boundaryLeft = direction === 'right-to-left' ? percent(1 - reveal) : percent(reveal);
  const boundaryOpacity = phase === 'wipe' ? 1 : 0;
  const percentShown = Math.round(reveal * 100);
  const stateOf = segment => segment === phase ? 'active'
    : (phase === 'wipe' && segment === 'before') || (phase === 'after' && segment !== 'after') ? 'done' : 'idle';
  const directionLabel = direction === 'left-to-right' ? '左 → 右' : '右 → 左';
  const directionCopy = direction === 'left-to-right' ? '从左向右' : '从右向左';
  const phaseCopy = phase === 'before'
    ? {label: '变换前', title: '先看原始画面', text: '保留变换前图像，随后' + directionCopy + '揭示变换后结果。'}
    : phase === 'wipe'
      ? {label: '擦除中', title: '沿边界逐列揭示', text: '两图同位叠放，动态边界显示当前揭示范围。'}
      : {label: '变换后', title: '变换后完全呈现', text: regions.length ? '高亮框按顺序出现，标示需要关注的位置。' : '两幅图像已完成整体对照。'};

  const regionHtml = visibleRegions.map(region => {
    const align = region.x + region.w / 2 > .5 ? 'right' : 'left';
    const place = region.y < .16 ? 'inside' : 'above';
    const style = 'left:' + percent(region.x) + '%;top:' + percent(region.y) + '%;width:' + percent(region.w) + '%;height:' + percent(region.h) + '%;opacity:' + round3(region.alpha);
    return '<div class="va-transform-region" data-region-index="' + region.index + '" data-state="' + (region.local >= 1 ? 'shown' : 'active') + '" style="' + style + '">' +
      '<span class="va-transform-region-tag" data-align="' + align + '" data-place="' + place + '">' + esc(region.label) + '</span></div>';
  }).join('');

  let legend = '';
  if (regions.length) {
    if (phase === 'after') {
      const itemsHtml = visibleRegions.map(region => {
        const state = region.local >= 1 ? 'shown' : 'active';
        return '<li class="va-transform-legend-item" data-region-index="' + region.index + '" data-state="' + state + '"><i aria-hidden="true"></i><span>' + esc(region.label) + '</span></li>';
      }).join('');
      legend = '<div class="va-transform-legend-head"><span>重点区域</span><span>已显示 ' + visibleRegions.length + ' / ' + regions.length + '</span></div>' +
        (itemsHtml ? '<ol class="va-transform-legend-list">' + itemsHtml + '</ol>' : '<p class="va-transform-legend-note">高亮框即将出现。</p>');
    } else {
      legend = '<div class="va-transform-legend-head"><span>重点区域</span><span>变换后标注</span></div>' +
        '<p class="va-transform-legend-note">' + regions.length + ' 处高亮将在变换完成后依次出现。</p>';
    }
  } else {
    legend = '<div class="va-transform-legend-head"><span>对照范围</span><span>整体画面</span></div>' +
      '<p class="va-transform-legend-note">未设置局部标注，直接比较完整画面。</p>';
  }

  return css + '<div class="va-transform" data-phase="' + phase + '" data-progress="' + reveal.toFixed(3) + '" data-time-progress="' + timeProgress.toFixed(3) + '" data-wipe-direction="' + direction + '" data-focus-count="' + regions.length + '" data-focus-visible="' + visibleRegions.length + '">' +
    '<figure class="va-transform-viewport" aria-label="变换前后图像对照">' +
      '<img class="va-transform-image va-transform-before" src="' + esc(before.image) + '" alt="' + esc(before.alt) + '">' +
      '<div class="va-transform-after-wrap" style="clip-path:' + clip + '">' +
        '<img class="va-transform-image va-transform-after" src="' + esc(after.image) + '" alt="' + esc(after.alt) + '">' +
      '</div>' +
      '<div class="va-transform-boundary" aria-hidden="true" style="left:' + boundaryLeft + '%;opacity:' + boundaryOpacity + '"><span></span></div>' +
      '<div class="va-transform-regions">' + regionHtml + '</div>' +
      '<div class="va-transform-badge va-transform-badge-before" data-state="' + (phase === 'before' ? 'active' : 'idle') + '"><i aria-hidden="true"></i>' + itemIcon(before,{size:14}) + '<span>' + esc(before.title) + '</span></div>' +
      '<div class="va-transform-badge va-transform-badge-after" data-state="' + (phase === 'after' ? 'active' : 'idle') + '"><i aria-hidden="true"></i>' + itemIcon(after,{size:14}) + '<span>' + esc(after.title) + '</span></div>' +
    '</figure>' +
    '<aside class="va-transform-rail" aria-label="前后变换进度">' +
      '<div class="va-transform-railhead"><span class="va-transform-eyebrow">擦除进度</span><strong class="va-transform-percent">' + percentShown + '%</strong></div>' +
      '<div class="va-transform-meter" role="progressbar" aria-label="变换后揭示进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percentShown + '"><i style="width:' + percentShown + '%"></i></div>' +
      '<div class="va-transform-stages" aria-label="阶段"><span data-state="' + stateOf('before') + '">' + esc(before.title) + '</span><span data-state="' + stateOf('wipe') + '">' + directionLabel + '</span><span data-state="' + stateOf('after') + '">' + esc(after.title) + '</span></div>' +
      '<div class="va-transform-copy"><span class="va-transform-kicker">' + phaseCopy.label + '</span><h5>' + phaseCopy.title + '</h5><p>' + phaseCopy.text + '</p></div>' +
      '<div class="va-transform-legend">' + legend + '</div>' +
    '</aside>' +
  '</div>';
}
