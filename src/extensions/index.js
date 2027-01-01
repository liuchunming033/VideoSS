// Optional rendering layers for existing components. Each module reads
// scene.extension and returns a compact evidence/annotation strip, or "" when
// the extension type does not match. The base component stays unchanged.
import {render as annotatedFigure} from './annotated-figure.js';
import {render as contentRetention} from './content-retention.js';
import {render as retrievalRanking} from './retrieval-ranking.js';
import {render as textSpotlight} from './text-spotlight.js';
import {render as equationSteps} from './equation-steps.js';
import {render as denoiseSteps} from './denoise-steps.js';
import {render as trendLines} from './trend-lines.js';
import {render as bars} from './bars.js';
import {render as runMetrics} from './run-metrics.js';
import {render as testMatrix} from './test-matrix.js';
import {render as diagnosticTable} from './diagnostic-table.js';
import {render as panelReplay} from './panel-replay.js';
import {render as duplicateFold} from './duplicate-fold.js';
import {render as architectureFocus} from './architecture-focus.js';
import {render as loopRenderer} from './loop.js';
import {render as mapping} from './mapping.js';
import {render as flow} from './flow.js';
import {render as branchingRuns} from './branching-runs.js';
import {render as tokenMerge} from './token-merge.js';
import {render as backpropSpan} from './backprop-span.js';
import {render as agenda} from './agenda.js';
import {render as documentJourney} from './document-journey.js';
import {render as cards} from './cards.js';

export const extensionRenderers=Object.freeze({
 'annotated-figure':annotatedFigure,'content-retention':contentRetention,'retrieval-ranking':retrievalRanking,
 'text-spotlight':textSpotlight,'equation-steps':equationSteps,'denoise-steps':denoiseSteps,
 'trend-lines':trendLines,'bars':bars,'run-metrics':runMetrics,'test-matrix':testMatrix,
 'diagnostic-table':diagnosticTable,'panel-replay':panelReplay,'duplicate-fold':duplicateFold,
 'architecture-focus':architectureFocus,loop:loopRenderer,mapping:mapping,flow:flow,
 'branching-runs':branchingRuns,'token-merge':tokenMerge,'backprop-span':backpropSpan,
 'agenda':agenda,'document-journey':documentJourney,'cards':cards
});
export const extensionComponents=Object.freeze(Object.keys(extensionRenderers));
