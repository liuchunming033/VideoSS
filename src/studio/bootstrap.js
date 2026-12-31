// Studio browser module; composed by scripts/studio.js.
guideRenderMotions();caseSelect(chosenCase);syncAll();
const validViews=["cover","components","assets","guide","cases"];
const initialView=typeof location!=="undefined"?location.hash.slice(1):"";
setView(validViews.includes(initialView)?initialView:"guide");
if(typeof window!=="undefined")window.addEventListener("hashchange",()=>{const next=location.hash.slice(1);if(validViews.includes(next)&&next!==view)setView(next)});
