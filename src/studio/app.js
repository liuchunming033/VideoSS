// Studio browser module; composed by scripts/studio.js.
const TONES={research:"研究绿",engineering:"工程蓝",quality:"质量紫红",insight:"洞察暖棕"};
const NAMES={course:"系列课程",concept:"技术概念",paper:"白皮书解读",insight:"行业研究",engineering:"工程实战"};
const LIMITS={course:[2,4],concept:[4,4],paper:[2,4],insight:[2,4],engineering:[4,4]};
const $=id=>document.getElementById(id),scene=()=>spec.scenes[0];
let spec=structuredClone(PRESETS.paper),ratio="3:4",target=0,selected=API.visualAssets[0],view="cover",lastPoster=null;
const tone=()=>scene().poster?.tone||API.coverTemplates[scene().template].tone;
const msg=(v,error=false,id="status")=>{const el=$(id);el.textContent=v;el.classList.toggle("error",error)};
const el=(name,cls,text)=>{const e=document.createElement(name);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function makeButton(text,fn,cls){const b=el("button",cls,text);b.type="button";b.onclick=fn;return b}
function syncTheme(){$("assetTone").value=tone();const [a,b,g]=API.coverTones[tone()];for(const [k,v] of Object.entries({accent:a,soft:b,gold:g}))document.documentElement.style.setProperty("--"+k,v)}
function setButtons(enabled){for(const k of ["saveSvg","savePng","saveJson"])$(k).disabled=!enabled}
function syncPreview(){
 syncTheme();
 try{
  const p=API.renderPoster(spec,{ratio});lastPoster=p;
  $("artboard").innerHTML=p.svg;$("artboard").dataset.ratio=ratio;
  $("dimensions").textContent=p.width+" × "+p.height+" px";
  $("previewTitle").textContent=NAMES[scene().template]+" · 实时预览";
  $("frameNote").textContent=ratio==="16:9"?"与视频开头封面共用同一 SVG 渲染器。":"已按所选画幅重新排版，而非直接裁切。";
  msg("已同步预览 · "+scene().items.filter(x=>x.icon).length+" 个语义图标");setButtons(true)
 }catch(e){lastPoster=null;msg(e.message,true);setButtons(false)}
}
function renderTemplates(){const root=$("templates");root.replaceChildren();for(const [k,v] of Object.entries(PRESETS)){
 const b=makeButton("",()=>loadTemplate(k),"template"+(k===scene().template?" active":""));b.setAttribute("aria-pressed",String(k===scene().template));let box=el("div");box.innerHTML=API.renderPoster(v,{ratio:"3:4"}).svg;b.append(box,el("span","",NAMES[k]));root.append(b)
}}
function loadTemplate(k){const priorId=scene().id;spec.scenes[0]=structuredClone(PRESETS[k].scenes[0]);if(priorId!==undefined)scene().id=priorId;else delete scene().id;if(spec.scenes.length===1)spec.title=PRESETS[k].title;target=0;selected=API.visualAssets.find(x=>x.id===scene().items[0]?.icon)||selected;syncAll();msg("已载入 "+NAMES[k]+" 模板")}
function renderTones(){const root=$("tones");root.replaceChildren();for(const [k,n] of Object.entries(TONES)){const b=makeButton("",()=>{scene().poster.tone=k;renderTones();syncPreview();renderNodes();renderAssets()},"tone"+(k===tone()?" active":""));b.setAttribute("aria-pressed",String(k===tone()));const sw=el("span","swatch");for(const c of [API.coverTones[k][0],API.coverTones[k][2]]){const i=el("i");i.style.background=c;sw.append(i)}b.append(sw,el("span","",n));root.append(b)}}
function syncFields(){const s=scene(),p=s.poster||(s.poster={});$("title").value=s.title;
 for(const f of ["lead","series","brand","footer","center"])$(f).value=p[f]||"";
 $("keywords").value=(p.keywords||[]).join(" · ");$("centerField").style.display=["concept","engineering"].includes(s.template)?"block":"none"}
function syncTarget(){const x=scene().items[target];$("targetName").textContent=x?(target+1)+". "+x.title:"请选择节点";$("clearIcon").disabled=!x?.icon}
function renderNodes(){const root=$("nodes"),items=scene().items,[min,max]=LIMITS[scene().template];target=Math.max(0,Math.min(items.length-1,target));root.replaceChildren();
 items.forEach((x,i)=>{const row=el("div","node"+(i===target?" active":""));const b=makeButton("",()=>{target=i;if(x.icon)selected=API.visualAssets.find(a=>a.id===x.icon)||selected;renderNodes();renderAssets()},"target");b.setAttribute("aria-label","选择节点 "+(i+1)+": "+x.title);b.setAttribute("aria-pressed",String(i===target));if(x.icon)b.innerHTML=API.renderIcon(x.icon,{tone:tone(),size:27});else b.textContent="+";
 const t=el("input");t.value=x.title;t.maxLength=100;t.setAttribute("aria-label","节点 "+(i+1)+" 标题");t.onfocus=()=>{target=i;root.querySelectorAll(".node").forEach((r,j)=>r.classList.toggle("active",j===i));syncTarget()};t.oninput=()=>{x.title=t.value;syncTarget();syncPreview()};
 const rm=makeButton("×",()=>{items.splice(i,1);target=Math.min(target,items.length-1);renderNodes();syncPreview();renderAssets()},"remove");rm.disabled=items.length<=min;rm.setAttribute("aria-label","删除节点 "+(i+1));row.append(b,t,rm);root.append(row)})
 $("nodeCount").textContent=items.length+" / "+max;$("addNode").disabled=items.length>=max;syncTarget()}
function renderAssets(){const items=API.searchIcons($("query").value,{group:$("group").value});const root=$("assetGrid");root.replaceChildren();$("assetCount").textContent=items.length+" / "+API.visualAssets.length+" 项资产";
 if(!items.length)root.append(el("div","empty","未找到匹配图标，请试试其他关键词。"));
 for(const x of items){const b=makeButton("",()=>{selected=x;if(view==="cover"){scene().items[target].icon=x.id;renderNodes();syncPreview();msg("已将 "+x.name+" 添加到 "+scene().items[target].title,false,"assetStatus")}else msg("已选择 "+x.name,false,"assetStatus");renderAssets()},"asset"+(selected?.id===x.id?" selected":""));b.title=x.id;b.setAttribute("aria-pressed",String(selected?.id===x.id));b.innerHTML=API.renderIcon(x.id,{tone:tone(),size:42});b.append(el("strong","",x.name),el("small","",x.id.split(".")[1]));root.append(b)}
 if(selected){$("selectedGlyph").innerHTML=API.renderIcon(selected.id,{tone:tone(),size:45});$("selectedName").textContent=selected.name;$("selectedId").textContent=selected.id;$("selectedTags").replaceChildren(...selected.tags.map(t=>el("span","",t)))}}
function syncAll(){syncFields();renderTemplates();renderTones();renderNodes();renderAssets();syncPreview()}
function setView(v){
 if(view==="components")componentPause();if(view==="cases")casePause();if(view==="guide")guideRun++;
 view=v;if(typeof location!=="undefined"&&location.hash!=="#"+v)location.hash=v;$("workspace").hidden=!["cover","assets"].includes(v);$("componentView").hidden=v!=="components";$("guideView").hidden=v!=="guide";$("casesView").hidden=v!=="cases";$("coverActions").hidden=v!=="cover";$("workspace").classList.toggle("full-library",v==="assets");
 for(const [key,id] of Object.entries({cover:"coverTab",components:"componentTab",assets:"assetTab",guide:"guideTab",cases:"casesTab"})){
  const tab=$(id);tab.classList.toggle("active",v===key);
  if(tab.tagName==="A")tab.setAttribute("aria-current",v===key?"page":"false");
 }
 if(v==="components"){componentMenu();componentConfigure(false)}
 else if(v==="guide"){guideRender();guideMotionAll()}
 else if(v==="cases"){caseRenderList();caseFrame(caseTime);caseScale()}
 else {renderAssets();syncPreview()}
}
function download(name,content,type){const u=URL.createObjectURL(new Blob([content],{type})),a=el("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function filename(){return (scene().title.replace(/[^\p{L}\p{N}_. -]+/gu,"-").slice(0,64)||"cover")+"-"+ratio.replace(":","x")}
async function copy(text,where="assetStatus"){try{await navigator.clipboard.writeText(text);msg("已复制",false,where)}catch{const t=el("textarea");t.value=text;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand("copy")}catch{}t.remove();msg(ok?"已复制":"复制不可用，可通过导出文件获取。",!ok,where)}}
function adopt(value){
 const incoming=value?.scenes?value:{schemaVersion:"1.0",title:value?.title?.replaceAll("\n"," ")||"技术视频",theme:"editorial",fps:30,scenes:[value]};
 const errs=API.validateComposition(incoming);if(errs.length)throw Error(errs.join("；"));
 const cover=incoming.scenes[0];if(cover.component!=="cover"||!cover.template)throw Error("第一场景必须是带 template 的 cover");
 API.renderPoster(incoming,{ratio});spec=structuredClone(incoming);spec.scenes[0].poster||={};target=0;selected=API.visualAssets.find(a=>a.id===scene().items[0]?.icon)||selected;syncAll()
}
for(const field of ["lead","series","brand","footer","center"])$(field).oninput=()=>{scene().poster[field]=$(field).value;syncPreview()};
$("title").oninput=()=>{scene().title=$("title").value;if(spec.scenes.length===1)spec.title=scene().title.replaceAll("\n"," ");syncPreview()};
$("keywords").oninput=()=>{scene().poster.keywords=$("keywords").value.split(/[·、,，]/).map(x=>x.trim()).filter(Boolean);syncPreview()};
$("addNode").onclick=()=>{scene().items.push({title:"新节点"});target=scene().items.length-1;renderNodes();syncPreview();renderAssets()};
$("clearIcon").onclick=()=>{delete scene().items[target].icon;renderNodes();syncPreview();renderAssets()};
for(const b of $("ratios").querySelectorAll("button"))b.onclick=()=>{ratio=b.dataset.ratio;for(const x of $("ratios").querySelectorAll("button"))x.classList.toggle("active",x===b);syncPreview()};
$("group").append(new Option("全部 8 个技术领域",""));for(const x of API.visualGroups)$("group").append(new Option(x.name,x.id));
$("query").oninput=renderAssets;$("group").onchange=renderAssets;for(const [k,n] of Object.entries(TONES))$("assetTone").append(new Option(n,k));$("assetTone").onchange=()=>{scene().poster.tone=$("assetTone").value;renderTones();syncPreview();renderNodes();renderAssets()};
$("coverTab").onclick=()=>setView("cover");$("assetTab").onclick=()=>setView("assets");
$("copyId").onclick=()=>copy(selected.id);$("copyItem").onclick=()=>copy(JSON.stringify({title:selected.name,icon:selected.id},null,2));$("saveIcon").onclick=()=>{download(selected.id+"-"+tone()+".svg",API.renderIcon(selected.id,{tone:tone(),size:192}),"image/svg+xml");msg("图标已导出",false,"assetStatus")};
$("saveJson").onclick=()=>{download("video-spec.json",JSON.stringify(spec,null,2),"application/json");msg("已导出统一 Video Spec")};
$("saveSvg").onclick=()=>{if(lastPoster){download(filename()+".svg",lastPoster.svg,"image/svg+xml");msg("已导出 SVG")}};
$("savePng").onclick=async()=>{if(!lastPoster)return;const p=lastPoster,name=filename(),button=$("savePng");button.disabled=true;const url=URL.createObjectURL(new Blob([p.svg],{type:"image/svg+xml"}));try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("SVG 图像加载失败"));img.src=url});const canvas=document.createElement("canvas");canvas.width=p.width;canvas.height=p.height;canvas.getContext("2d").drawImage(img,0,0,p.width,p.height);const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG 编码失败")),"image/png"));const u=URL.createObjectURL(blob),a=el("a");a.href=u;a.download=name+".png";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);msg("已导出 "+p.width+" × "+p.height+" PNG")}catch(e){msg("PNG 导出失败："+e.message+"，请使用 SVG 导出。",true)}finally{URL.revokeObjectURL(url);button.disabled=!lastPoster}};
$("importBtn").onclick=()=>$("importFile").click();$("importFile").onchange=async e=>{try{const file=e.target.files[0];if(file){adopt(JSON.parse(await file.text()));setView("cover");msg("已导入 "+file.name+" · 保留其余场景")}}catch(err){setView("cover");msg("导入失败："+err.message,true)}finally{e.target.value=""}};
$("jsonBtn").onclick=()=>{$("jsonText").value=JSON.stringify(spec,null,2);msg("",false,"jsonStatus");$("specDialog").showModal()};$("closeSpec").onclick=()=>$("specDialog").close();$("copySpec").onclick=()=>copy($("jsonText").value,"jsonStatus");$("applySpec").onclick=()=>{try{adopt(JSON.parse($("jsonText").value));$("specDialog").close();setView("cover");msg("已应用 Video Spec")}catch(e){msg(e.message,true,"jsonStatus")}};
for(const [k,img] of Object.entries(REFS)){const item=el("div");const b=makeButton("",()=>{loadTemplate(k);$("refs").close()});const photo=el("img");photo.src=img;photo.alt=NAMES[k]+" 原始设计稿";b.append(photo);item.append(b,el("p","",NAMES[k]));$("referenceGrid").append(item)}
$("refBtn").onclick=()=>$("refs").showModal();$("closeRefs").onclick=()=>$("refs").close();
