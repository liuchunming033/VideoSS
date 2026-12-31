import {dir,write,writeJSON,copy,clean,read} from './paths.js';
import {catalog,visualAssets,renderIcon,coverTones,renderPoster,compileComposition} from '../src/index.js';
import {designTokens} from '../src/studio/design.js';
import {bundle,safeScript} from './bundle.js';
import {makePlayer} from './player-template.js';
import {makeVisualStudio,makeAtlas} from './visual-studio.js';
import {makeStoryboard} from './storyboard.js';
import {collectStudioData} from './studio.js';

export function buildLibrary(data=collectStudioData()){
 const out=dir.library;clean(out);
 const {manifest,presets,cases}=data;
 const css=read('src/style.css');
 write(out,'catalog.html',read('scripts/catalog-template.html').replace('/* ASSET_CSS */',()=>css).replace('/* ASSET_BUNDLE */',()=>safeScript(bundle())));
 write(out,'visual-studio.html',makeVisualStudio());
 copy(out,'cover-studio.html','src/components/covers/workbench.html');
 writeJSON(out,'component-catalog.json',catalog);
 writeJSON(out,'visual-catalog.json',visualAssets);
 writeJSON(out,'design-tokens.json',designTokens);
 copy(out,'video-spec.schema.json','schemas/video-spec.schema.json');
 for(const tone of Object.keys(coverTones))for(const icon of visualAssets)write(out,'icons/'+tone+'/'+icon.id+'.svg',renderIcon(icon.id,{tone,size:192}));
 write(out,'semantic-visual-atlas.svg',makeAtlas());
 for(const c of manifest.covers){
  const spec=presets[c.id];
  writeJSON(out,c.source,spec);
  copy(out,'references/'+c.id+'.png',c.reference);
  for(const ratio of ['3:4','9:16','16:9'])write(out,'posters/'+c.id+'-'+ratio.replace(':','x')+'.svg',renderPoster(spec,{ratio}).svg);
 }
 for(const c of manifest.cases){
  const spec=cases[c.id];compileComposition(spec);
  writeJSON(out,c.source,spec);
  write(out,c.id+'.html',makePlayer(spec));
  write(out,c.id+'-storyboard.html',makeStoryboard(spec));
  if(c.coverTemplate){
   write(out,'case-posters/'+c.id+'.svg',renderPoster(spec,{ratio:'16:9'}).svg);
   for(const ratio of ['3:4','9:16'])write(out,'case-posters/'+c.id+'-'+ratio.replace(':','x')+'.svg',renderPoster(spec,{ratio}).svg);
  }
 }
 const portable={...manifest,covers:manifest.covers.map(c=>({...c,reference:'references/'+c.id+'.png',preview:'posters/'+c.id+'-3x4.svg'})),cases:manifest.cases.map(c=>({...c,player:c.id+'.html',storyboard:c.id+'-storyboard.html',...(c.coverTemplate?{preview:'case-posters/'+c.id+'.svg'}:{})})),schema:'video-spec.schema.json',icons:'icons/',atlas:'semantic-visual-atlas.svg'};
 writeJSON(out,'studio-manifest.json',portable);
 console.log('Built library: '+JSON.stringify(portable.counts));
 return portable;
}
