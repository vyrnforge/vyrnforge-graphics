import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {resolveNpmCli,resolvePlaywrightCli,runExecutable} from './subprocess.mjs';

test('direct Node execution preserves arguments and working directory without a shell',async()=>{
    const cwd=await mkdtemp(path.join(tmpdir(),'vf subprocess & spaces-'));
    try{
        const payload=['two words','a&b','%PATH%','!bang!','^caret','(paren)','a"b','trailing\\',''];
        const result=JSON.parse(runExecutable(process.execPath,
            ['-e','console.log(JSON.stringify({args:process.argv.slice(1),cwd:process.cwd()}))','--',...payload],
            {cwd,capture:true}));
        assert.deepEqual(result.args,payload);
        assert.equal(path.resolve(result.cwd),path.resolve(cwd));
    }finally{await rm(cwd,{recursive:true,force:true});}
});
test('npm CLI resolution uses the Node installation, not a Windows command shim',async()=>{
    const directory=await mkdtemp(path.join(tmpdir(),'vf toolchain-'));
    try{
        const npm=path.join(directory,'node_modules','npm');
        await mkdir(path.join(npm,'bin'),{recursive:true});
        await writeFile(path.join(npm,'package.json'),JSON.stringify({name:'npm',bin:{npm:'bin/npm-cli.js'}}));
        await writeFile(path.join(npm,'bin','npm-cli.js'),'');
        const nodePath=path.join(directory,'node.exe');
        assert.equal(resolveNpmCli({nodePath,platform:'win32',searchPath:''}),path.join(npm,'bin','npm-cli.js'));
        await rm(npm,{recursive:true,force:true});
        assert.throws(()=>resolveNpmCli({nodePath,platform:'win32',searchPath:''}),/Cannot locate npm CLI/);
    }finally{await rm(directory,{recursive:true,force:true});}
});
test('installed npm and package-owned Playwright CLI execute directly with the locked versions',()=>{
    const require=createRequire(import.meta.url);
    const installed=require('@playwright/test/package.json').version;
    const npm=runExecutable(process.execPath,[resolveNpmCli(),'--version'],{capture:true}).trim();
    const playwright=runExecutable(process.execPath,[resolvePlaywrightCli(require),'--version'],{capture:true}).trim();
    assert.match(npm,/^\d+\.\d+\.\d+$/);
    assert.equal(installed,'1.65.1');
    assert.equal(playwright,'Version '+installed);
});
