import {render as cover} from "./cover.js";
import {render as hook} from "./hook.js";
import {render as agenda} from "./agenda.js";
import {render as cards} from "./cards.js";
import {render as compare} from "./compare.js";
import {render as flow} from "./flow.js";
import {render as architecture} from "./architecture.js";
import {render as loop} from "./loop.js";
import {render as mapping} from "./mapping.js";
import {render as tree} from "./tree.js";
import {render as code} from "./code.js";
import {render as trace} from "./trace.js";
import {render as metric} from "./metric.js";
import {render as bars} from "./bars.js";
import {render as chart} from "./chart.js";
import {render as paper} from "./paper.js";
import {render as table} from "./table.js";
import {render as takeaway} from "./takeaway.js";
import {renderPanelReplay, renderCodeResults, renderContextTimeline, renderRollbackCompare, renderTestMatrix, renderDiagnosticTable} from "./engineering-motion.js";
import {renderDocumentJourney, renderHoldoutReveal, renderRecapWall} from "./presentation-motion.js";
import {renderBranchingRuns, renderEvidenceTrace, renderCoverageZoom, renderRunMetrics, renderTrendLines, renderMappingFanIn, renderJudgeCalibration, renderScoreWiring} from "./evaluation-motion.js";
import {render as textSpotlight} from './text-spotlight.js';
import {render as retrievalRanking} from './retrieval-ranking.js';
import {render as architectureFocus} from './architecture-focus.js';
import {render as contentRetention} from './content-retention.js';
import {render as equationSteps} from './equation-steps.js';
import {render as dataFunnel} from './data-funnel.js';
import {render as frameTransform} from './frame-transform.js';
import {render as deadlineRace} from './deadline-race.js';
import {render as duplicateFold} from './duplicate-fold.js';
import {render as annotatedFigure} from './annotated-figure.js';
import {render as thresholdRange} from './threshold-range.js';
import {render as parameterDials} from './parameter-dials.js';
import {render as evidenceGapMatrix} from './evidence-gap-matrix.js';
import {render as backpropSpan} from './backprop-span.js';
import {render as tokenMerge} from './token-merge.js';
import {render as denoiseSteps} from './denoise-steps.js';
import {render as tokenHeatmap} from './token-heatmap.js';
import {render as wakeCycleTimeline} from './wake-cycle-timeline.js';
import {demos} from "./examples.js";
export const components=Object.freeze({cover:{render:cover,min:1,max:4},
hook:{render:hook,min:2,max:2},
agenda:{render:agenda,min:1,max:4},
cards:{render:cards,min:1,max:6},
compare:{render:compare,min:2,max:2},
flow:{render:flow,min:2,max:4},
architecture:{render:architecture,min:1,max:4},
loop:{render:loop,min:2,max:6},
mapping:{render:mapping,min:1,max:4},
tree:{render:tree,min:1,max:7},
code:{render:code,min:1,max:1},
trace:{render:trace,min:1,max:4},
metric:{render:metric,min:1,max:3},
bars:{render:bars,min:1,max:5},
chart:{render:chart,min:1,max:5},
paper:{render:paper,min:2,max:2},
table:{render:table,min:1,max:5},
takeaway:{render:takeaway,min:1,max:3},
"panel-replay":{render:renderPanelReplay,min:2,max:4},
"code-results":{render:renderCodeResults,min:1,max:5},
"context-timeline":{render:renderContextTimeline,min:2,max:7},
"rollback-compare":{render:renderRollbackCompare,min:2,max:2},
 "test-matrix":{render:renderTestMatrix,min:2,max:60},
"diagnostic-table":{render:renderDiagnosticTable,min:2,max:5},
"document-journey":{render:renderDocumentJourney,min:2,max:5},
"branching-runs":{render:renderBranchingRuns,min:2,max:5},
"evidence-trace":{render:renderEvidenceTrace,min:2,max:5},
"coverage-zoom":{render:renderCoverageZoom,min:2,max:5},
"run-metrics":{render:renderRunMetrics,min:2,max:6},
"trend-lines":{render:renderTrendLines,min:2,max:2},
"mapping-fan-in":{render:renderMappingFanIn,min:2,max:7},
"judge-calibration":{render:renderJudgeCalibration,min:2,max:6},
"score-wiring":{render:renderScoreWiring,min:2,max:6},
"holdout-reveal":{render:renderHoldoutReveal,min:2,max:2},
 "recap-wall":{render:renderRecapWall,min:5,max:7},
 "text-spotlight":{render:textSpotlight,min:2,max:6},
 "retrieval-ranking":{render:retrievalRanking,min:2,max:5},
 "architecture-focus":{render:architectureFocus,min:2,max:6},
 "content-retention":{render:contentRetention,min:2,max:5},
 "equation-steps":{render:equationSteps,min:2,max:5},
 "data-funnel":{render:dataFunnel,min:2,max:5},
 "frame-transform":{render:frameTransform,min:2,max:2},
 "deadline-race":{render:deadlineRace,min:2,max:4},
 "duplicate-fold":{render:duplicateFold,min:3,max:7},
 "annotated-figure":{render:annotatedFigure,min:1,max:5},
 "threshold-range":{render:thresholdRange,min:2,max:5},
 "parameter-dials":{render:parameterDials,min:2,max:6},
 "evidence-gap-matrix":{render:evidenceGapMatrix,min:2,max:5},
 "backprop-span":{render:backpropSpan,min:3,max:8},
 "token-merge":{render:tokenMerge,min:2,max:5},
 "denoise-steps":{render:denoiseSteps,min:2,max:5},
 "token-heatmap":{render:tokenHeatmap,min:4,max:40},
 "wake-cycle-timeline":{render:wakeCycleTimeline,min:2,max:6}});
export const catalog=demos.map(({id,name,group,desc,...example})=>({id,name,group,description:desc,minItems:components[id].min,maxItems:components[id].max,example:{component:id,...example}}));
