import {coverTones,editorialPaper,editorialInk,iconMidtone} from './editorial.js';
export const themes=Object.freeze({
 editorial:{name:'出版编辑 · 封面同源',paper:editorialPaper,ink:editorialInk,accent:coverTones.research[0],secondary:coverTones.research[0],soft:coverTones.research[1],highlight:coverTones.research[2],rule:coverTones.research[0],muted:'#53645e'},
 clean:{name:'清白工程',paper:'#ffffff',ink:'#142d40',accent:'#476aab',secondary:'#20756c',soft:'#edf1f4',rule:'#c9d4df',muted:'#566b7c'},
 night:{name:'深色技术',paper:'#15252c',ink:'#f1ede4',accent:'#efaa79',secondary:'#92c8bd',soft:'#283e46',rule:'#46616a',muted:'#a2b7b9'}
});
export function themeStyle(id,tone='research'){
 let t=themes[id];if(!t)throw new Error('Unknown theme: '+id);
 if(id==='editorial'){const [accent,soft,highlight]=coverTones[tone]||coverTones.research;t={...t,accent,secondary:accent,soft,highlight,rule:accent};}
 t={...t,'icon-soft':id==='night'?t.secondary:iconMidtone(t.accent),'icon-highlight':t.highlight||t.secondary};
 return Object.entries(t).filter(([k])=>k!=='name').map(([k,v])=>'--va-'+k+':'+v).join(';');
}
