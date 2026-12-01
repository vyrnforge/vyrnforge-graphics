/** Linux hosted-runner advisory observation. No archive upload; no raw response in logs. */
import {spawnSync} from 'node:child_process';
import {summarizeAudit} from './supply-chain-checks.mjs';

const result=spawnSync('pnpm',['audit','--json','--registry=https://registry.npmjs.org/'],{
    encoding:'utf8',shell:false,timeout:90000,maxBuffer:8*1024*1024
});
const report=result.error?{status:'unavailable',reason:'audit subprocess failed or timed out'}:summarizeAudit(result.stdout??'',result.status);
console.log('GRAPHICS_REGISTRY_AUDIT_V1 '+JSON.stringify({observedAt:new Date().toISOString(),githubRunId:process.env.GITHUB_RUN_ID??null,checkoutSha:process.env.GITHUB_SHA??null,...report}));
// Advisory coverage is diagnostic (registry availability and findings require review).
// Existing deterministic candidate gates remain mandatory. Never label unavailable as clear.
