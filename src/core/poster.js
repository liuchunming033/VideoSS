import {renderCoverSvg} from '../components/covers/index.js';
import {assertScene,assertComposition} from './validate.js';
export function renderPoster(spec,options={}){
 const scene=Array.isArray(spec?.scenes)?assertComposition(spec).scenes[0]:assertScene(spec);
 if(scene.component!=='cover'||!scene.template)throw Error('Poster export requires an editorial cover as first scene');
 return renderCoverSvg(scene,options);
}
