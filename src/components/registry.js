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
takeaway:{render:takeaway,min:1,max:3}});
export const catalog=demos.map(({id,name,group,desc,...example})=>({id,name,group,description:desc,minItems:components[id].min,maxItems:components[id].max,example:{component:id,...example}}));
