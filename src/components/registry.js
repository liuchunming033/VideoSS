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
import {render as prefixCache} from './prefix-cache.js';
import {render as observationMasking} from './observation-masking.js';
import {render as retrievalHop} from './retrieval-hop.js';
import {render as indexBuild} from './index-build.js';
import {render as quotaRebalance} from './quota-rebalance.js';
import {render as vetoGate} from './veto-gate.js';
import {render as durableWorkflow} from './durable-workflow.js';
import {render as versionInvalidation} from './version-invalidation.js';
import {render as memoryLifecycle} from './memory-lifecycle.js';
import {render as recedingPlan} from './receding-plan.js';
import {render as promptPatch} from './prompt-patch.js';
import {render as bootstrapCi} from './bootstrap-ci.js';
import {render as streamingDraft} from './streaming-draft.js';
import {render as videoPatches} from './video-patches.js';
import {render as crossFrameAttention} from './cross-frame-attention.js';
import {render as filmstripReview} from './filmstrip-review.js';
import {render as mergeVersions} from './merge-versions.js';
import {render as commandFiles} from './command-files.js';
import {render as weightInspect} from './weight-inspect.js';
import {render as speculativeDecode} from './speculative-decode.js';
import {render as eventMetricMatrix} from './event-metric-matrix.js';
import {render as samplingLoop} from './sampling-loop.js';
import {render as queueBatch} from './queue-batch.js';
import {render as graphExplore} from './graph-explore.js';
import {render as trajectoryFilter} from './trajectory-filter.js';
import {render as layerPipeline} from './layer-pipeline.js';
import {render as scoreHeatmap} from './score-heatmap.js';
import {render as causalAttention} from './causal-attention.js';
import {render as embeddingSpace} from './embedding-space.js';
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
 "wake-cycle-timeline":{render:wakeCycleTimeline,min:2,max:6},
 "prefix-cache":{render:prefixCache,min:2,max:6},
 "observation-masking":{render:observationMasking,min:2,max:6},
 "retrieval-hop":{render:retrievalHop,min:2,max:4},
 "index-build":{render:indexBuild,min:2,max:5},
 "quota-rebalance":{render:quotaRebalance,min:2,max:5},
 "veto-gate":{render:vetoGate,min:2,max:5},
 "durable-workflow":{render:durableWorkflow,min:3,max:6},
 "version-invalidation":{render:versionInvalidation,min:2,max:5},
 "memory-lifecycle":{render:memoryLifecycle,min:2,max:6},
 "receding-plan":{render:recedingPlan,min:2,max:6},
 "prompt-patch":{render:promptPatch,min:2,max:6},
 "bootstrap-ci":{render:bootstrapCi,min:2,max:4},
 "streaming-draft":{render:streamingDraft,min:2,max:6},
 "video-patches":{render:videoPatches,min:2,max:5},
 "cross-frame-attention":{render:crossFrameAttention,min:2,max:4},
 "filmstrip-review":{render:filmstripReview,min:3,max:5},
 "merge-versions":{render:mergeVersions,min:2,max:5},
 "command-files":{render:commandFiles,min:2,max:5},
 "weight-inspect":{render:weightInspect,min:2,max:4},
 "speculative-decode":{render:speculativeDecode,min:3,max:6},
 "event-metric-matrix":{render:eventMetricMatrix,min:3,max:5},
 "sampling-loop":{render:samplingLoop,min:2,max:5},
 "queue-batch":{render:queueBatch,min:3,max:5},
 "graph-explore":{render:graphExplore,min:2,max:6},
 "trajectory-filter":{render:trajectoryFilter,min:3,max:5},
 "layer-pipeline":{render:layerPipeline,min:2,max:4,continuous:true},
 "score-heatmap":{render:scoreHeatmap,min:2,max:6},
 "causal-attention":{render:causalAttention,min:2,max:6},
 "embedding-space":{render:embeddingSpace,min:2,max:5}});
export const catalog=demos.map(({id,name,group,desc,...example})=>({id,name,group,description:desc,minItems:components[id].min,maxItems:components[id].max,example:{component:id,...example}}));
