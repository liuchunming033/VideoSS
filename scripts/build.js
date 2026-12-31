import {collectStudioData,buildStudio} from './studio.js';
import {buildLibrary} from './library.js';
import {buildWebsite} from './website.js';
import {dir,clean} from './paths.js';
const task=process.argv[2]||'all';
if(!['all','library','studio','website'].includes(task))throw Error('Unknown build target: '+task);
const data=collectStudioData();
if(task==='studio'){clean(dir.standalone);buildStudio(data)}
else if(task==='library'){buildLibrary(data)}
else {
 const manifest=buildLibrary(data);
 clean(dir.standalone);buildStudio(data);
 buildWebsite(manifest);
}
