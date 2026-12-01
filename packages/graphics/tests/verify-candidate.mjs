/** Required private candidate verification. No registry publication or artifact upload. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repository = path.resolve(root, '../..');
const require = createRequire(import.meta.url);
const tsc = require.resolve('typescript/bin/tsc');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const run = (cmd, args, cwd = root, capture = false, env = process.env) =>
    execFileSync(cmd, args, { cwd, env, encoding: 'utf8', stdio: capture ? ['ignore','pipe','inherit'] : 'inherit', shell: process.platform === 'win32' && /\.cmd$/.test(cmd) });
const manifest = JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
assert.equal(manifest.private, true);
assert.equal(manifest.name, '@vyrnforge/graphics');
assert.equal(manifest.license, 'SEE LICENSE IN LICENSE');
assert.equal(await readFile(path.join(root,'LICENSE'),'utf8'), await readFile(path.join(repository,'LICENSE'),'utf8'));
assert.deepEqual(manifest.dependencies ?? {}, {});
assert.equal(manifest.peerDependenciesMeta.react.optional, true);

run(process.execPath, ['build.mjs']);
const tests = (await readdir(path.join(root,'tests'))).filter(p=>p.endsWith('.test.js')).map(p=>'tests/'+p);
run(process.execPath, ['--test', ...tests]);
run(process.execPath, [tsc,'--noEmit','-p','tests/tsconfig.json']);

const temp = await mkdtemp(path.join(tmpdir(),'vf-graphics-private-'));
try {
    const packed = JSON.parse(run(npm,['pack','--ignore-scripts','--json','--pack-destination',temp],root,true))[0];
    assert(packed.files.some(f=>f.path==='LICENSE'));
    assert(packed.files.every(f=>/^(?:dist\/|docs\/|README\.md$|LICENSE$|package\.json$)/.test(f.path)), 'Unexpected source or test in packed payload');
    const tarball = path.join(temp, path.basename(packed.filename));
    await access(tarball);
    const bytes = await readFile(tarball);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
    assert.equal(packed.integrity, integrity, 'npm pack integrity does not match tarball bytes');
    const consumer = path.join(temp,'consumer');
    const modules = path.join(consumer,'node_modules');
    const scope = path.join(modules,'@vyrnforge');
    await mkdir(scope,{recursive:true});
    // Install the exact packed bytes into an isolated consumer, not a source symlink.
    // GNU tar interprets a Windows drive-letter archive path as a remote host.
    // Both archive and extraction directory are relative to the temporary cwd.
    run('tar',['-xzf',path.basename(tarball),'-C',path.relative(temp,scope).split(path.sep).join('/')],temp);
    await rename(path.join(scope,'package'),path.join(scope,'graphics'));
    const installed = path.join(scope,'graphics');
    const extracted = JSON.parse(await readFile(path.join(installed,'package.json'),'utf8'));
    for(const key of ['name','version','private','type','license','exports','peerDependencies','peerDependenciesMeta'])
        assert.deepEqual(extracted[key],manifest[key], 'Packed manifest mismatch: '+key);
    assert.deepEqual(await readFile(path.join(installed,'LICENSE')), await readFile(path.join(repository,'LICENSE')));
    await writeFile(path.join(consumer,'package.json'),JSON.stringify({private:true,type:'module'}));
    const entries=Object.keys(manifest.exports).map(k=>k==='.'?manifest.name:manifest.name+'/'+k.slice(2));
    const native=entries.filter(k=>!k.includes('/react'));
    await writeFile(path.join(consumer,'native.mjs'),`
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
assert.throws(()=>require.resolve('react'),{code:'MODULE_NOT_FOUND'});
for(const name of ${JSON.stringify(native)})await import(name);
const {Scene2D,Shape2D}=await import('@vyrnforge/graphics/2d');
const {Scene3D,Geometry,Mesh}=await import('@vyrnforge/graphics/3d');
assert.equal(new Scene2D().add(Shape2D.circle('circle',10)).id,'circle');
assert.equal(new Scene3D('scene').add(new Mesh('box',Geometry.box())).geometry.triangleCount,12);
await assert.rejects(import('@vyrnforge/graphics/src/core.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
console.log('Packed native consumer: passed without React');
`);
    run(process.execPath,['native.mjs'],consumer);
    // Reuse exact React and declaration versions from the locked installed toolchain.
    for(const name of ['react','react-dom','@types/react','@types/react-dom']){
        const source=path.dirname(require.resolve(name+'/package.json'));
        const target=path.join(modules,name);
        await mkdir(path.dirname(target),{recursive:true});
        await symlink(source,target,'junction');
    }
    await writeFile(path.join(consumer,'react.mjs'),`
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToString} from 'react-dom/server';
for(const name of ${JSON.stringify(entries)})await import(name);
const {Graphics2D}=await import('@vyrnforge/graphics/react/2d');
const {Scene2D,Camera2D}=await import('@vyrnforge/graphics/2d');
assert.match(renderToString(createElement(Graphics2D,{scene:new Scene2D(),camera:new Camera2D()})),/<div/);
console.log('Packed React consumer: passed');
`);
    run(process.execPath,['react.mjs'],consumer);
    await writeFile(path.join(consumer,'consumer.ts'),entries.map((e,i)=>'import type * as Surface'+i+' from '+JSON.stringify(e)+';').join('\n')+'\nexport type Surfaces=['+entries.map((_,i)=>'typeof Surface'+i).join(',')+'];\n');
    await writeFile(path.join(consumer,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'NodeNext',moduleResolution:'NodeNext',strict:true,noEmit:true,skipLibCheck:false},include:['consumer.ts']}));
    run(process.execPath,[tsc,'-p','tsconfig.json'],consumer);
    console.log('Packed private consumer: all runtime and type exports verified, license included');
    assert.equal(createHash('sha256').update(await readFile(tarball)).digest('hex'),sha256,'Tarball changed during verification');
    console.log('GRAPHICS_PRIVATE_PACK_V1 '+JSON.stringify({name:manifest.name,version:manifest.version,private:true,
        checkoutSha:run('git',['rev-parse','HEAD'],repository,true).trim(),githubRunId:process.env.GITHUB_RUN_ID??null,
        githubRunAttempt:process.env.GITHUB_RUN_ATTEMPT??null,node:process.version,npm:run(npm,['--version'],root,true).trim(),
        sha256,integrity,bytes:bytes.length,scope:'local tarball native/React runtime and types; browser uses built dist',retained:false}));
} finally {
    await rm(temp,{recursive:true,force:true});
}
if(process.env.CI==='true'){
    // Install with the same package-local Playwright version used by the browser harness.
    run(pnpm,['exec','playwright','install','--with-deps','chromium'],root);
    run(process.execPath,['tests/browser-conformance.mjs'],root,false,{...process.env,VF_BROWSER:'chromium'});
}
console.log('Graphics private candidate verification passed.');
