import { tiles2D } from './scene.js';
/** Merge only adjacent identical opaque hex-color tiles. Images and alpha paints remain individual. */
export function* tileRuns2D(g,range){
    let run=null;
    for(const tile of tiles2D(g,range)){
        const merge=tile.entry.type==='color'&&/^#[0-9a-f]{6}$/i.test(tile.entry.color);
        if(run&&merge&&run.merge&&run.row===tile.row&&run.column+run.count===tile.column&&run.index===tile.index){
            run.count++;run.width+=tile.width;
        }else{
            if(run)yield run;
            run={...tile,count:1,merge};
        }
    }
    if(run)yield run;
}
