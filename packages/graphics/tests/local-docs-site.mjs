/** Fixed, repository-owned docs inputs. No general Markdown renderer or deployment. */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {build} from 'esbuild';
import {packedSignatures} from './api-signatures.mjs';
import {sha256,snapshotTree} from './artifact-identity.mjs';

const ids=['start','native-2d','native-3d','react','react-2d','react-3d','api','compatibility','playground'];
const route=id=>id==='start'?'index.html':id+'.html';
export const siteFiles=[...ids.map(route),'native-2d.js','native-3d.js','react-2d.js','react-3d.js','site.css','inventory.json','api-signatures.json','support-evidence.json','site-provenance.json','LICENSE.txt'].sort();
const html=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const posix=p=>p.split(path.sep).join('/');
const repoBase='https://github.com/vyrnforge/vyrnforge-graphics/';

function inline(source,link){
    let output='',offset=0;
    const pattern=/\x60([^\x60\n]+)\x60|\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;
    for(const m of source.matchAll(pattern)){
        output+=html(source.slice(offset,m.index));offset=m.index+m[0].length;
        if(m[1]!==undefined)output+='<code>'+html(m[1])+'</code>';
        else if(m[2]!==undefined)output+='<strong>'+html(m[2])+'</strong>';
        else output+='<a href="'+html(link(m[4]))+'">'+html(m[3])+'</a>';
    }
    return output+html(source.slice(offset));
}
// Supported blocks: headings, simple paragraphs, unordered lists and pipe tables.
// Everything else is literal escaped text; never interpret raw HTML or evaluate code.
export function renderMarkdown(source,link){
    const lines=source.replaceAll('\r\n','\n').split('\n'),out=[];
    const cells=line=>line.trim().slice(1,-1).split('|').map(c=>c.trim());
    const row=(line,tag)=>'<tr>'+cells(line).map(c=>'<'+tag+(tag==='th'?' scope="col"':'')+'>'+inline(c,link)+'</'+tag+'>').join('')+'</tr>';
    for(let i=0;i<lines.length;){
        const line=lines[i];
        if(!line.trim()){i++;continue;}
        const heading=line.match(/^(#{1,6}) (.+)$/);
        if(heading){const tag='h'+heading[1].length;out.push('<'+tag+'>'+inline(heading[2],link)+'</'+tag+'>');i++;continue;}
        if(line.startsWith('- ')){
            const items=[];while(i<lines.length&&lines[i].startsWith('- '))items.push('<li>'+inline(lines[i++].slice(2),link)+'</li>');
            out.push('<ul>'+items.join('')+'</ul>');continue;
        }
        if(line.startsWith('|')&&line.endsWith('|')){
            const width=cells(line).length;
            assert(lines[i+1]?.startsWith('|')&&lines[i+1].endsWith('|')&&cells(lines[i+1]).length===width&&cells(lines[i+1]).every(c=>/^:?-{3,}:?$/.test(c)),'Invalid docs table');
            const header=row(line,'th'),body=[];i+=2;
            while(i<lines.length&&lines[i].startsWith('|')&&lines[i].endsWith('|')){assert.equal(cells(lines[i]).length,width,'Table width mismatch');body.push(row(lines[i++],'td'));}
            out.push('<div class="table-scroll" role="region" aria-label="Scrollable table" tabindex="0"><table><thead>'+header+'</thead><tbody>'+body.join('')+'</tbody></table></div>');continue;
        }
        out.push('<p>'+inline(line,link)+'</p>');i++;
    }
    return out.join('\n');
}
export function resolveDocsLink(link,{from,pages,repository,checkoutSha}){
    if(link.startsWith('https://')){
        const url=new URL(link);
        assert(url.origin==='https://github.com'&&!url.username&&!url.password&&url.pathname.startsWith('/vyrnforge/vyrnforge-graphics/'),'External docs link not allowlisted');
        return url.href;
    }
    assert(/^[A-Za-z0-9_./-]+$/.test(link)&&!link.startsWith('/'),'Invalid relative docs link');
    const target=path.posix.normalize(path.posix.join(path.posix.dirname(from),link));
    assert(!target.startsWith('../')&&target!=='..'&&existsSync(path.join(repository,target)),'Missing or escaping docs link: '+link);
    const local=pages.find(p=>'docs/'+p.path===target);
    if(local)return route(local.id);
    if(target==='docs/api/inventory.json')return 'inventory.json';
    if(target==='standards/support-evidence.json')return 'support-evidence.json';
    // Link, do not copy legacy docs or the source tree into the private preview.
    return repoBase+'blob/'+checkoutSha+'/'+target.split('/').map(encodeURIComponent).join('/');
}
export function validateNativeInputs({inputs,outputs},consumer,installed,dimension){
    assert(['2d','3d'].includes(dimension));
    const dist=path.resolve(installed,'dist'),staging=path.resolve(consumer,'docs-source');
    const local=new Set(['native-'+dimension+'.js','native-controller.js','docs-native-'+dimension+'.ts']);
    const sdk=[],seen=new Set();
    for(const file of Object.keys(inputs)){
        const absolute=path.resolve(consumer,file);
        if(absolute.startsWith(dist+path.sep)){
            const relative=posix(path.relative(dist,absolute));
            const allowed=dimension==='2d'?/^(?:2d\/[\w-]+\.js|shared\/viewport\.js)$/:/^(?:3d\/[\w-]+\.js|shared\/viewport\.js|core\.js|rendering\.js|spatial\.js|advanced\.js|viewport\.js)$/;
            assert(allowed.test(relative),'Opposite-dimension or adapter SDK input: '+relative);sdk.push(relative);
        }else{
            assert(absolute.startsWith(staging+path.sep),'Unexpected non-packed native bundle input');
            const relative=posix(path.relative(staging,absolute));
            assert(local.has(relative),'Unexpected native source input: '+relative);seen.add(relative);
        }
    }
    assert.deepEqual([...seen].sort(),[...local].sort());
    assert(sdk.includes(dimension+'/index.js'),'Missing packed public entrypoint');
    assert(Object.values(outputs).every(o=>o.imports.length===0),'Native bundle contains unresolved external imports');
    return sdk.sort();
}
export function validateReactInputs({inputs,outputs},consumer,installed,dimension){
    assert(['2d','3d'].includes(dimension));
    const dist=path.resolve(installed,'dist'),staging=path.resolve(consumer,'docs-source'),modules=path.resolve(consumer,'node_modules');
    const local=new Set(['react-'+dimension+'.ts','react-controller.ts']),seen=new Set(),sdk=[],framework=[];
    for(const file of Object.keys(inputs)){
        const absolute=path.resolve(consumer,file);
        if(absolute.startsWith(dist+path.sep)){
            const relative=posix(path.relative(dist,absolute));
            const native=dimension==='2d'?/^(?:2d\/[\w-]+\.js|shared\/viewport\.js)$/:/^(?:3d\/[\w-]+\.js|shared\/viewport\.js|core\.js|rendering\.js|spatial\.js|advanced\.js|viewport\.js)$/;
            assert(native.test(relative)||relative==='react/'+dimension+'.js'||relative==='react/view.js','Unexpected or opposite SDK input: '+relative);
            sdk.push(relative);
        }else if(absolute.startsWith(staging+path.sep)){
            const relative=posix(path.relative(staging,absolute));assert(local.has(relative),'Unexpected React demo source');seen.add(relative);
        }else{
            assert(absolute.startsWith(modules+path.sep),'Non-consumer React input');
            const relative=posix(path.relative(modules,absolute));
            assert(/^(?:react|react-dom|scheduler)\/[\w./-]+\.js$/.test(relative),'Unexpected framework input: '+relative);framework.push(relative);
        }
    }
    assert.deepEqual([...seen].sort(),[...local].sort());
    for(const file of [dimension+'/index.js','react/'+dimension+'.js','react/view.js'])assert(sdk.includes(file),'Missing packed '+file);
    for(const name of ['react/','react-dom/','scheduler/'])assert(framework.some(f=>f.startsWith(name)),'Missing locked framework '+name);
    assert(Object.values(outputs).every(o=>o.imports.length===0),'Unresolved optional bundle import');
    return {sdkInputs:sdk.sort(),frameworkInputs:framework.sort()};
}
function reactMarkup(id){
    const two=id==='react-2d',dimension=two?'2D':'3D';
    return '<section class="demo" aria-labelledby="demo-title"><h2 id="demo-title">Optional React '+dimension+' playground</h2>'+
      '<p id="demo-description">Development StrictMode fixture. React owns the host, native owns the renderer. Replace scene/camera or label to recreate; backend, mode and callbacks update in place. Selection controls provide a non-pointer alternative.</p>'+
      '<div class="demo-controls"><button id="demo-mount" type="button">Mount</button><button id="demo-unmount" type="button" disabled>Unmount</button>'+
      '<label for="demo-backend">Requested backend</label><select id="demo-backend" disabled><option value="canvas">Canvas</option>'+
      (two?'<option value="svg">SVG</option>':'<option value="auto">Auto</option><option value="webgl">WebGL2 (experimental)</option>')+'</select>'+
      '<label for="demo-mode">Render mode</label><select id="demo-mode" disabled><option value="demand">Demand</option><option value="continuous">Continuous</option></select>'+
      '<button id="demo-mutate" type="button" disabled>'+(two?'Move circle':'Rotate box')+'</button><button id="demo-reset" type="button" disabled>Reset</button>'+
      '<button id="demo-select" type="button" disabled>Select object</button><button id="demo-clear" type="button" disabled>Clear selection</button>'+
      '<button id="demo-replace" type="button" disabled>Replace scene and camera</button><button id="demo-label" type="button" disabled>Change label</button>'+
      '<button id="demo-callback" type="button" disabled>Replace callbacks</button></div>'+
      '<div id="demo-host" aria-describedby="demo-description"></div><p id="demo-status" role="status" data-mounted="false">Unmounted</p>'+
      '<p id="demo-selection" role="status">No selection</p><output id="demo-stats">No active renderer</output><p id="demo-error" role="alert"></p>'+
      '<p>Selected fixture observations, not a full React version or physical GPU support claim.</p></section>';
}
function signatureMarkup(reference,checkoutSha){
    const code=s=>'<pre><code>'+html(s)+'</code></pre>';
    return '<section aria-label="Packed declaration reference"><h2>Declared signatures and members</h2><p><a href="api-signatures.json">Machine-readable signature reference</a>. Public declared members are shown; follow base classes for inherited declarations. These are TypeScript signatures, not behavioral guarantees.</p>'+
      reference.symbols.map(s=>'<details><summary>'+html(s.declaredName)+' — '+html(s.kind)+'</summary><p>'+html(s.exposures.map(e=>e.entrypoint+': '+e.name).join(', '))+
      ' · <a href="'+repoBase+'blob/'+checkoutSha+'/'+s.source+'">Source declaration</a></p>'+s.declarations.map(d=>code(d.signature)).join('')+'</details>').join('')+
      '<h2>React supporting declaration types</h2><p>These are referenced types, not deep-import entrypoints.</p>'+reference.support.map(s=>'<details><summary>'+html(s.name)+'</summary>'+code(s.signature)+'</details>').join('')+'</section>';
}
function demoMarkup(id){
    const two=id==='native-2d',dimension=two?'2D':'3D';
    return '<section class="demo" aria-labelledby="demo-title"><h2 id="demo-title">Native '+dimension+' playground</h2>'+
      '<p id="demo-description">'+(two?'A single circle on a dark background. Move the circle, select it by clicking or using the selection button, and switch between Canvas and SVG.':'A blue box viewed with a 3D camera. Rotate the box, select it using the scene or selection button, and compare the requested and effective rendering backend. Canvas is degraded.')+
      ' The buttons provide non-pointer alternatives. Mount and unmount are explicit.</p>'+
      '<div class="demo-controls"><button id="demo-mount" type="button">Mount</button><button id="demo-unmount" type="button" disabled>Unmount</button>'+
      '<label for="demo-backend">Requested backend</label><select id="demo-backend" disabled><option value="canvas">Canvas</option>'+
      (two?'<option value="svg">SVG</option>':'<option value="auto">Auto</option><option value="webgl">WebGL2 (experimental)</option>')+'</select>'+
      '<button id="demo-mutate" type="button" disabled>'+(two?'Move circle':'Rotate box')+'</button><button id="demo-reset" type="button" disabled>Reset</button>'+
      '<button id="demo-select" type="button" disabled>Select object</button><button id="demo-clear" type="button" disabled>Clear selection</button></div>'+
      '<div id="demo-host" aria-describedby="demo-description"></div><p id="demo-status" role="status" data-mounted="false">Unmounted</p>'+
      '<p id="demo-selection" role="status">No selection</p><output id="demo-stats">No active renderer</output><p id="demo-error" role="alert"></p>'+
      '<p>Counts are scoped renderer observations, not FPS, GPU timing or device memory.</p></section>';
}
function shell(page,pages,body){
    const native=page.id==='native-2d'||page.id==='native-3d';
    const optional=page.id==='react-2d'||page.id==='react-3d';
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
      '<title>'+html(page.title)+' — Vyrnforge Graphics</title><link rel="icon" href="data:,"><link rel="stylesheet" href="site.css"></head>'+
      '<body><a class="skip" href="#main">Skip to content</a><header><strong>Vyrnforge Graphics SDK</strong><p>Private evaluation documentation · local preview only</p></header>'+
      '<div class="layout"><nav aria-label="Documentation"><ul>'+pages.map(p=>'<li><a href="'+route(p.id)+'"'+(p.id===page.id?' aria-current="page"':'')+'>'+html(p.title)+'</a></li>').join('')+'</ul></nav>'+
      '<main id="main" tabindex="-1">'+body+(native?demoMarkup(page.id):optional?reactMarkup(page.id):'')+'</main></div>'+
      '<footer><p>Vyrnforge · source-available evaluation candidate. No production, publication or distribution approval.</p><p><a href="LICENSE.txt">License</a> · <a href="site-provenance.json">Build provenance</a></p></footer>'+
      (native||optional?'<script type="module" src="'+page.id+'.js"></script>':'')+'</body></html>\n';
}
export function checkSiteInventory(files){
    assert.deepEqual(files.map(f=>f.path).sort(),siteFiles,'Unexpected or missing static output');
}
export async function buildDocsSite({repository,consumer,installed,artifact}){
    assert.match(artifact.checkoutSha,/^[a-f0-9]{40}$/);
    const nav=JSON.parse(await readFile(path.join(repository,'docs/navigation.json'),'utf8'));
    assert.deepEqual(nav.pages.map(p=>p.id),ids);
    for(const page of nav.pages)assert(/^[\w/-]+\.md$/.test(page.path)&&!page.path.includes('..'));
    const inputNames=['docs/navigation.json',...nav.pages.map(p=>'docs/'+p.path),'docs/api/inventory.json','standards/support-evidence.json',
        'docs/site/site.css','docs/site/native-controller.js','docs/site/native-2d.js','docs/site/native-3d.js','docs/site/react-2d.ts','docs/site/react-3d.ts','docs/site/react-controller.ts',
        'packages/graphics/examples/docs-native-2d.ts','packages/graphics/examples/docs-native-3d.ts','packages/graphics/tests/local-docs-site.mjs','packages/graphics/tests/api-signatures.mjs'].sort();
    const inputs=new Map(await Promise.all(inputNames.map(async name=>[name,await readFile(path.join(repository,name))])));
    const sourceFiles=inputNames.map(name=>({path:name,sha256:sha256(inputs.get(name))}));
    const sourceSha256=sha256(JSON.stringify(sourceFiles));
    const staging=path.join(consumer,'docs-source'),out=path.join(consumer,'docs-output'),repeat=path.join(consumer,'docs-repeat');
    const license=await readFile(path.join(installed,'LICENSE'));
    await mkdir(staging);
    for(const name of ['native-controller.js','native-2d.js','native-3d.js','react-2d.ts','react-3d.ts','react-controller.ts'])await writeFile(path.join(staging,name),inputs.get('docs/site/'+name));
    for(const name of ['docs-native-2d.ts','docs-native-3d.ts'])await writeFile(path.join(staging,name),inputs.get('packages/graphics/examples/'+name));
    const manifest=JSON.parse(await readFile(path.join(installed,'package.json'),'utf8'));
    const reference=packedSignatures(installed,manifest,JSON.parse(inputs.get('docs/api/inventory.json').toString('utf8')));
    async function buildOne(destination){
        await mkdir(destination);
        const write=(name,bytes)=>writeFile(path.join(destination,name),bytes);
        for(const page of nav.pages){
            const from='docs/'+page.path;
            const markup=renderMarkdown(inputs.get(from).toString('utf8'),link=>resolveDocsLink(link,{from,pages:nav.pages,repository,checkoutSha:artifact.checkoutSha}));
            await write(route(page.id),shell(page,nav.pages,markup+(page.id==='api'?signatureMarkup(reference,artifact.checkoutSha):'')));
        }
        await write('site.css',inputs.get('docs/site/site.css'));
        await write('inventory.json',inputs.get('docs/api/inventory.json'));
        await write('api-signatures.json',JSON.stringify(reference,null,2)+'\n');
        await write('support-evidence.json',inputs.get('standards/support-evidence.json'));
        await write('LICENSE.txt',license);
        const bundles=[];
        for(const dimension of ['2d','3d']){
            const result=await build({absWorkingDir:consumer,entryPoints:[path.join(staging,'native-'+dimension+'.js')],bundle:true,metafile:true,
                write:false,format:'esm',platform:'browser',target:'es2022',charset:'utf8',legalComments:'inline',sourcemap:false});
            const sdkInputs=validateNativeInputs(result.metafile,consumer,installed,dimension);
            assert.equal(result.outputFiles.length,1);
            const bytes=result.outputFiles[0].contents;
            await write('native-'+dimension+'.js',bytes);
            bundles.push({dimension,sha256:sha256(bytes),bytes:bytes.length,sdkInputs});
        }
        for(const dimension of ['2d','3d']){
            const result=await build({absWorkingDir:consumer,entryPoints:[path.join(staging,'react-'+dimension+'.ts')],bundle:true,metafile:true,
                write:false,format:'esm',platform:'browser',target:'es2022',charset:'utf8',legalComments:'inline',sourcemap:false,
                preserveSymlinks:true,define:{'process.env.NODE_ENV':'"development"'}});
            const receipt=validateReactInputs(result.metafile,consumer,installed,dimension);
            assert.equal(result.outputFiles.length,1);
            const bytes=result.outputFiles[0].contents;await write('react-'+dimension+'.js',bytes);
            bundles.push({dimension:'react-'+dimension,sha256:sha256(bytes),bytes:bytes.length,...receipt});
        }
        const provenance={schema:'graphics-docs-site-v1',checkoutSha:artifact.checkoutSha,lockSha256:artifact.lockSha256,
            archiveSha256:artifact.archiveSha256,packageTreeSha256:artifact.packageTreeSha256,distSha256:artifact.distSha256,
            packageVersion:JSON.parse(await readFile(path.join(installed,'package.json'),'utf8')).version,
            node:artifact.node,npm:artifact.npm,pnpmPin:artifact.pnpmPin,esbuildVersion:artifact.esbuildVersion,typescriptVersion:artifact.typescriptVersion,
            reactVersion:artifact.reactVersion,reactDomVersion:artifact.reactDomVersion,schedulerVersion:artifact.schedulerVersion,
            apiReference:{symbols:reference.symbols.length,exposures:reference.symbols.reduce((n,s)=>n+s.exposures.length,0),members:reference.symbols.reduce((n,s)=>n+s.declarations.reduce((m,d)=>m+d.members.length,0),0),supportTypes:reference.support.length},
            sourceSha256,sourceFiles,bundles,scope:'local evaluation only; no retention or deployment'};
        await write('site-provenance.json',JSON.stringify(provenance,null,2)+'\n');
        const snapshot=await snapshotTree(destination);checkSiteInventory(snapshot.files);
        // Every internal static link is allowlisted; repo source links remain external hyperlinks only.
        for(const name of nav.pages.map(p=>route(p.id))){
            const page=await readFile(path.join(destination,name),'utf8');
            for(const match of page.matchAll(/(?:href|src)="([^"]+)"/g)){
                const value=match[1];
                assert(siteFiles.includes(value)||value==='#main'||value==='data:,'||value.startsWith(repoBase),'Unknown static route: '+value);
            }
        }
        return {snapshot,provenance};
    }
    const first=await buildOne(out),second=await buildOne(repeat);
    assert.deepEqual(first,second,'Repeated static docs build differs');
    assert.match(first.snapshot.sha256,/^[a-f0-9]{64}$/);
    if(process.env.VF_EXPECTED_DOCS_SHA256!==undefined){
        assert.match(process.env.VF_EXPECTED_DOCS_SHA256,/^[a-f0-9]{64}$/,'Missing canonical static docs digest');
        assert.equal(first.snapshot.sha256,process.env.VF_EXPECTED_DOCS_SHA256,'Static docs differ from canonical candidate');
    }
    await rm(repeat,{recursive:true,force:true});
    return {directory:out,sha256:first.snapshot.sha256,files:first.snapshot.files,provenance:first.provenance};
}
export async function verifyDocsUnchanged(site){
    assert.deepEqual(await snapshotTree(site.directory),{sha256:site.sha256,files:site.files},'Static docs changed after verification');
}
export async function serveDocsSite(site){
    await verifyDocsUnchanged(site);
    const content=new Map(await Promise.all(siteFiles.map(async name=>[name,await readFile(path.join(site.directory,name))])));
    const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8'};
    const server=createServer((req,res)=>{
        const name=req.url==='/'?'index.html':req.url?.slice(1);
        if(!['GET','HEAD'].includes(req.method)||req.headers.host!=='127.0.0.1:'+server.address().port||!content.has(name)){res.writeHead(404);res.end();return;}
        res.setHeader('Content-Type',types[path.extname(name)]);
        res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
        res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'");
        res.end(req.method==='HEAD'?undefined:content.get(name));
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()))};
}
export async function previewDocsSite(site){
    assert(process.env.GITHUB_ACTIONS!=='true'&&process.env.CI!=='true','Interactive preview prohibited in CI');
    const server=await serveDocsSite(site);
    console.log('Private evaluation preview (loopback only): '+server.url+' — Ctrl+C to stop and remove temporary files.');
    try{await new Promise(resolve=>{const done=()=>{process.off('SIGINT',done);process.off('SIGTERM',done);resolve();};process.once('SIGINT',done);process.once('SIGTERM',done);});}
    finally{await server.close();}
}
