/** Development-only subprocess helpers; never execute package-manager command shims. */
import {execFileSync} from 'node:child_process';
import {existsSync,realpathSync,readFileSync} from 'node:fs';
import path from 'node:path';

function packageBin(directory,name) {
    const manifest=JSON.parse(readFileSync(path.join(directory,'package.json'),'utf8'));
    const bin=typeof manifest.bin==='string'?manifest.bin:manifest.bin?.[name];
    if(typeof bin!=='string')throw Error('Missing CLI bin: '+name);
    const resolved=path.resolve(directory,bin);
    if(!resolved.startsWith(path.resolve(directory)+path.sep)||!existsSync(resolved))
        throw Error('Invalid CLI bin: '+name);
    return resolved;
}

// Standard Node distributions put npm beside node.exe (Windows) or in ../lib/node_modules (Unix).
// Some Unix distribution packages instead expose npm-cli.js via a PATH symlink.
// Never execute a .cmd/.bat shim, parse shell text, or resolve npm from the consumer's cwd.
export function resolveNpmCli({nodePath=process.execPath,platform=process.platform,searchPath=process.env.PATH??''}={}) {
    const directory=path.dirname(nodePath);
    const candidates=[path.join(directory,'node_modules','npm'),path.resolve(directory,'../lib/node_modules/npm')];
    if(platform!=='win32'){
        for(const entry of searchPath.split(path.delimiter).filter(Boolean)){
            const command=path.join(entry,'npm');
            if(!path.isAbsolute(command)||!existsSync(command))continue;
            const real=realpathSync(command);
            if(path.basename(real)==='npm-cli.js')candidates.push(path.resolve(path.dirname(real),'..'));
        }
    }
    for(const candidate of candidates){
        if(!existsSync(path.join(candidate,'package.json')))continue;
        const manifest=JSON.parse(readFileSync(path.join(candidate,'package.json'),'utf8'));
        if(manifest.name==='npm')return packageBin(candidate,'npm');
    }
    throw Error('Cannot locate npm CLI from the installed Node distribution; use the pinned Node toolchain.');
}
export function resolvePlaywrightCli(require) {
    return packageBin(path.dirname(require.resolve('@playwright/test/package.json')),'playwright');
}
export function runExecutable(cmd,args,{cwd,env=process.env,capture=false}={}) {
    return execFileSync(cmd,args,{cwd,env,encoding:'utf8',stdio:capture?['ignore','pipe','inherit']:'inherit',shell:false});
}
