import {collectStudioData,buildStudio} from './studio.js';
import {buildLibrary} from './library.js';
import {dir,clean} from './paths.js';

const task=process.argv[2]||'all';
if(!['all','library','studio'].includes(task))throw Error('Unknown build target: '+task);
const data=collectStudioData();
if(task!=='studio')buildLibrary(data);
if(task!=='library'){
 clean(dir.standalone);
 buildStudio(data);
}
