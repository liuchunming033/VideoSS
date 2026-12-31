// Shared identity tokens — both cover SVG and editorial video use this source.
export const editorialPaper='#f6f3e9';
export const editorialInk='#222a27';
export const editorialSerif='Noto Serif CJK SC, Songti SC, SimSun, Georgia, serif';
export const editorialSans='Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif';
export const editorialBrand='AI 工程笔记';
export const coverTones=Object.freeze({
 research:Object.freeze(['#225b52','#dce9de','#e7bc62']),
 engineering:Object.freeze(['#234b73','#dce6ee','#e9af63']),
 quality:Object.freeze(['#783e55','#efdfe4','#eab569']),
 insight:Object.freeze(['#885536','#eee1d4','#e7b967'])
});
// Muted midtone preserves distinction from dark ink at small icon sizes.
export function iconMidtone(hex){
 const rgb=[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*.54+parseInt(editorialPaper.slice(i,i+2),16)*.46));
 return '#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('');
}
