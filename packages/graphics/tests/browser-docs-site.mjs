import assert from 'node:assert/strict';
import {exerciseReactDocs} from './browser-react-docs.mjs';
import {inspectRouteAccessibility,exerciseKeyboardAccessibility} from './browser-docs-accessibility.mjs';
import {serveDocsSite,verifyDocsUnchanged} from './local-docs-site.mjs';

export async function runDocsBrowser({browser,engine,site,artifact}){
    const server=await serveDocsSite(site);
    let context;
    try{
        context=await browser.newContext({viewport:{width:1024,height:768}});
        const errors=[],unexpected=[],failed=[];
        await context.route('**/*',route=>{
            if(route.request().url().startsWith(server.url))return route.continue();
            unexpected.push(route.request().url());return route.abort();
        });
        const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
        page.on('response',r=>{if(r.status()>=400)failed.push(r.status());});
        await page.goto(server.url);
        for(const request of ['archive.tgz','docs-source/native-2d.js','node_modules/@vyrnforge/graphics/package.json','site.css?unexpected=1'])
            assert.equal((await page.request.get(server.url+request)).status(),404,'Unexpected route served');
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Skip to content');
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
        const routes=new Map([['Start here','index.html'],['Native 2D','native-2d.html'],['Native 3D','native-3d.html'],
            ['Optional React','react.html'],['React 2D','react-2d.html'],['React 3D','react-3d.html'],['API inventory','api.html'],['Compatibility and evidence','compatibility.html'],['Playground architecture','playground.html']]);
        const nav=()=>page.getByRole('navigation',{name:'Documentation'});
        const destination=name=>new URL(routes.get(name),server.url).href;
        async function assertRoute(name){
            // A click can return before a newly committed WebKit document has parsed its heading.
            // Wait for the exact destination and full load, not a fixed sleep or a retry of a failed test.
            await page.waitForURL(destination(name),{waitUntil:'load'});
            await page.waitForLoadState('load');
            const heading=page.getByRole('heading',{level:1});
            await heading.waitFor({state:'visible'});
            assert.equal(page.url(),destination(name),'Wrong destination: '+name);
            assert.equal(await heading.count(),1,'Expected exactly one heading: '+name);
            assert.equal(await nav().locator('[aria-current="page"]').count(),1,'Expected one current link: '+name);
            assert.equal(await nav().locator('[aria-current="page"]').textContent(),name,'Wrong current link: '+name);
        }
        async function navigate(name){
            const link=nav().getByRole('link',{name,exact:true});
            assert.equal(await link.getAttribute('href'),routes.get(name),'Wrong navigation href: '+name);
            if(page.url()!==destination(name)){
                await Promise.all([page.waitForURL(destination(name),{waitUntil:'load'}),link.click()]);
            }
            await assertRoute(name);
        }
        const layouts=[],accessibilityRoutes=[];
        for(const width of [1024,375]){
            await page.setViewportSize({width,height:768});
            for(const name of routes.keys()){
                await navigate(name);
                const fit=await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
                assert(fit,'Horizontal page overflow: '+name+' at '+width);
                layouts.push({route:name,width,fit});
                accessibilityRoutes.push(await inspectRouteAccessibility(page,name,width));
            }
        }
        const results=[];
        for(const [dimension,name] of [['2d','Native 2D'],['3d','Native 3D']]){
            await page.setViewportSize({width:375,height:768});
            await navigate(name);
            const host=page.locator('#demo-host'),status=page.locator('#demo-status'),stats=page.locator('#demo-stats');
            const waitFrame=()=>page.waitForFunction(()=>Number(document.querySelector('#demo-stats')?.dataset.frames)>0);
            const nextFrame=async action=>{const before=Number(await stats.getAttribute('data-frames'));await action();await page.waitForFunction(n=>Number(document.querySelector('#demo-stats')?.dataset.frames)>n,before);};
            const button=name=>page.getByRole('button',{name,exact:true});
            assert.equal(await host.locator('canvas,svg').count(),0);
            await button('Mount').focus();await page.keyboard.press('Enter');await waitFrame();
            assert.equal(await host.locator('canvas').count(),1);assert.equal(await status.getAttribute('data-effective'),'canvas');
            assert.equal(await host.getByRole('img').count(),1);
            await nextFrame(()=>button(dimension==='2d'?'Move circle':'Rotate box').click());
            if(dimension==='2d'){
                await nextFrame(()=>host.getByRole('img').click());
                assert.equal(await page.locator('#demo-selection').textContent(),'No selection','Moved circle must not pick at old center');
            }
            await nextFrame(()=>button('Reset').click());
            await nextFrame(async()=>{await button('Select object').focus();await page.keyboard.press('Enter');});
            assert.match(await page.locator('#demo-selection').textContent(),dimension==='2d'?/Selected: marker/:/Selected: box/);
            await nextFrame(async()=>{await button('Clear selection').focus();await page.keyboard.press('Enter');});
            assert.equal(await page.locator('#demo-selection').textContent(),'No selection');
            await host.getByRole('img').click();
            assert.match(await page.locator('#demo-selection').textContent(),dimension==='2d'?/Selected: marker/:/Selected: box/);
            const first=await host.locator('canvas').elementHandle();
            const requested=dimension==='2d'?'svg':'auto';
            await nextFrame(()=>page.getByLabel('Requested backend').selectOption(requested));
            const effective=await status.getAttribute('data-effective');
            assert.equal(await status.getAttribute('data-requested'),requested);
            if(dimension==='2d'){
                assert.equal(effective,'svg');assert.equal(await host.locator('svg').count(),1);
                assert.equal(await first.evaluate(e=>e.isConnected),false);
            }else assert(['canvas','webgl'].includes(effective),'Invalid effective backend');
            assert.equal(await host.locator(':scope > canvas,:scope > svg').count(),1);
            await nextFrame(()=>button('Reset').click());
            assert.equal(await status.getAttribute('data-effective'),'canvas');
            await page.setViewportSize({width:1024,height:768});
            await page.waitForFunction(()=>{const host=document.getElementById('demo-host'),canvas=host.querySelector('canvas');return canvas&&canvas.width>=host.clientWidth;});
            const disposedSurface=await host.locator('canvas').elementHandle();
            await button('Unmount').click();
            assert.equal(await disposedSurface.evaluate(e=>e.isConnected),false);
            assert.equal(await host.locator('canvas,svg').count(),0);
            assert.equal(await status.getAttribute('data-mounted'),'false');
            assert.equal(await stats.textContent(),'No active renderer');
            assert.equal(await page.evaluate(()=>document.activeElement.id),'demo-mount');
            await page.setViewportSize({width:375,height:768});
            await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
            assert.equal(await stats.textContent(),'No active renderer');assert.equal(await host.locator('canvas,svg').count(),0);
            await button('Mount').click();await waitFrame();
            await button('Unmount').click();assert.equal(await host.locator('canvas,svg').count(),0);
            // Navigate away from an active fixture, then return; no retained surface in the new/restored page.
            await button('Mount').click();await waitFrame();
            await page.evaluate(()=>{
                sessionStorage.removeItem('vf-demo-pagehide');
                // Register after the actual page-owned cleanup listener, observe its resulting DOM state.
                window.addEventListener('pagehide',()=>sessionStorage.setItem('vf-demo-pagehide',JSON.stringify({
                    mounted:document.getElementById('demo-status').dataset.mounted,
                    surfaces:document.querySelectorAll('#demo-host canvas,#demo-host svg').length,
                    stats:document.getElementById('demo-stats').textContent
                })),{once:true});
            });
            await navigate('Start here');
            assert.deepEqual(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('vf-demo-pagehide'))),{mounted:'false',surfaces:0,stats:'No active renderer'});
            await page.goBack({waitUntil:'load'});
            await assertRoute(name);
            assert.equal(await host.locator('canvas,svg').count(),0);
            assert.equal(await status.getAttribute('data-mounted'),'false');
            results.push({dimension,requested,effective,initialBackend:'canvas',reset:true,picking:true,keyboardMount:true,
                keyboardSelectionAlternative:true,resize:true,dispose:true,remount:true,navigationCleanup:true});
        }
        const reactDemos=await exerciseReactDocs({page,navigate,assertRoute});
        const accessibility=await exerciseKeyboardAccessibility({page,navigate});
        await navigate('API inventory');
        assert.equal(await page.locator('main details').count(),site.provenance.apiReference.symbols+site.provenance.apiReference.supportTypes);
        assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);assert.deepEqual(failed,[]);
        await verifyDocsUnchanged(site);
        const receipt={checkoutSha:artifact.checkoutSha,archiveSha256:artifact.archiveSha256,packageTreeSha256:artifact.packageTreeSha256,
            distSha256:artifact.distSha256,siteSha256:site.sha256,browser:engine,browserVersion:browser.version(),layouts,demos:results,reactDemos,accessibility:{routes:accessibilityRoutes,...accessibility},apiReference:site.provenance.apiReference,
            scope:'local exact static output; selected native and optional React fixtures; keyboard and responsive smoke, not accessibility qualification',passed:true};
        console.log('GRAPHICS_DOCS_BROWSER_V1 '+JSON.stringify(receipt));return receipt;
    }finally{try{await context?.close();}finally{await server.close();}}
}
