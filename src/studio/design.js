import {editorialPaper,editorialInk,editorialBrand,editorialSerif,editorialSans,coverTones} from '../themes/editorial.js';
import {coverRatios} from '../components/covers/index.js';
import {presets} from '../animations/presets.js';
// Published design guide: colors/fonts/ratios/preset IDs use the canonical engine sources.
// Body spacing documents the editorial CSS baseline; it is not a second renderer.
export const designTokens=Object.freeze({
 version:'1.0.0',
 identity:{paper:editorialPaper,ink:editorialInk,brand:editorialBrand,headline:editorialSerif,body:editorialSans},
 tones:coverTones,
 bodyCanvas:{width:960,height:540,left:42,right:40,top:83,bottom:69,titlePx:34,bodyPx:16},
 coverRatios,
 iconViewBox:'0 0 64 64',
 animation:{presets:Object.keys(presets),defaultDuration:.55}
});
