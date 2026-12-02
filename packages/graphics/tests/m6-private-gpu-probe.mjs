/** Private headed Chromium diagnostic; not physical qualification. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {assertPrivateExecution} from './m6-private-candidate.mjs';
import {observeWebglProbe,validateWebglProbe,classifyGpu} from './browser-webgl-probe.mjs';
import {checkIdentity} from './qualification-evidence.mjs';

export async function runPrivateGpuProbe({context,installed,artifact}){
    assertPrivateExecution();
    assert.equal(context.mode,'verify');assert.equal(context.gpuProbe,true);assert.equal(context.plan.gpuProbeApproved,true);
    checkIdentity(artifact);
    for(const key of ['checkoutSha','archiveSha256','packageTreeSha256','distSha256','lockSha256'])assert.equal(artifact[key],context.plan.expected[key]);
    const receipt={schema:'graphics-private-gpu-probe-v1',checkoutSha:artifact.checkoutSha,archiveSha256:artifact.archiveSha256,
        packageTreeSha256:artifact.packageTreeSha256,distSha256:artifact.distSha256,lockSha256:artifact.lockSha256,
        manifestSha256:context.plan.retainedManifestSha256,deviceId:context.plan.deviceId,capturePolicyId:context.plan.capturePolicyId,
        browser:'chromium',browserVersion:null,profile:'headed-disable-software-rasterizer',classification:'unknown',
        observation:null,errors:[],result:'failed',physicalConfirmed:false,productionApproved:false,distributionApproved:false};
    let browser,server;
    try{
        server=createServer(async(req,res)=>{
            try{
                const url=new URL(req.url,'http://localhost');
                if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><html lang="en"><meta charset="utf-8"><title>Private GPU probe</title><body></body></html>');return;}
                if(!/^\/dist\/[\w./-]+\.js$/.test(url.pathname))throw Error('Unsupported path');
                const file=path.resolve(installed,'.'+url.pathname);
                if(!file.startsWith(path.join(installed,'dist')+path.sep))throw Error('Invalid path');
                res.setHeader('Content-Type','text/javascript');res.end(await readFile(file));
            }catch{res.statusCode=404;res.end();}
        });
        await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
        browser=await chromium.launch({headless:false,args:['--disable-software-rasterizer']});
        receipt.browserVersion=browser.version();
        const page=await browser.newPage({viewport:{width:800,height:800}});
        page.on('pageerror',e=>receipt.errors.push(e.message));
        const origin='http://127.0.0.1:'+server.address().port;
        await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
        await page.goto(origin);
        receipt.observation=await observeWebglProbe(page);
        receipt.classification=classifyGpu(receipt.observation);
        validateWebglProbe(receipt.observation);
        assert.equal(receipt.classification,'hardware-candidate','Software, virtual, unavailable or masked renderer cannot pass this probe');
        assert.deepEqual(receipt.errors,[]);
        receipt.result='passed';
    }catch(e){receipt.errors.push(String(e?.message??e));}
    finally{
        try{await browser?.close();}catch(e){receipt.errors.push(String(e?.message??e));receipt.result='failed';}
        if(server?.listening)await new Promise(resolve=>server.close(resolve));
    }
    return receipt;
}
