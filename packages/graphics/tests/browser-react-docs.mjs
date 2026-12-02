import assert from 'node:assert/strict';

// Actual generated optional pages. Observations come from the real adapter's onReady/disposed/surface state.
export async function exerciseReactDocs({page,navigate,assertRoute}){
    const observations=[];
    for(const [dimension,name] of [['2d','React 2D'],['3d','React 3D']]){
        await page.setViewportSize({width:375,height:768});await navigate(name);
        const host=page.locator('#demo-host'),status=page.locator('#demo-status'),stats=page.locator('#demo-stats');
        const button=name=>page.getByRole('button',{name,exact:true});
        const metric=async key=>Number(await status.getAttribute('data-'+key));
        const wait=async (key,value)=>page.waitForFunction(([key,value])=>document.getElementById('demo-status').dataset[key]===String(value),[key,value]);
        const frame=()=>page.waitForFunction(()=>Number(document.getElementById('demo-stats').dataset.frames)>0);
        const noErrors=async()=>assert.equal(await page.locator('#demo-error').textContent(),'');
        const mounted=async()=>{await wait('mounted',true);await frame();assert.equal(await host.locator('canvas,svg').count(),1);await noErrors();};
        assert.equal(await host.locator('canvas,svg').count(),0);
        await button('Mount').focus();await page.keyboard.press('Enter');await mounted();
        const initial=await metric('ready');assert(initial>=2,'Development StrictMode must replay mount');
        assert.equal(await metric('disposed'),initial-1);
        const initialSurface=await host.getByRole('img').elementHandle();
        await button(dimension==='2d'?'Move circle':'Rotate box').click();
        if(dimension==='2d'){
            await host.getByRole('img').click();await wait('picks',1);assert.equal(await page.locator('#demo-selection').textContent(),'No selection');
        }
        await button('Reset').click();
        await button('Select object').focus();await page.keyboard.press('Enter');
        assert.equal(await page.locator('#demo-selection').textContent(),'Selected fixture object');
        await button('Clear selection').focus();await page.keyboard.press('Enter');
        assert.equal(await page.locator('#demo-selection').textContent(),'No selection');
        let picks=await metric('picks');
        await host.getByRole('img').click();await wait('picks',picks+1);
        assert.match(await page.locator('#demo-selection').textContent(),dimension==='2d'?/Selected: marker/:/Selected: box/);
        assert.equal(await status.getAttribute('data-last-pick-callback'),'0');
        await button('Replace callbacks').click();await wait('callback',1);
        picks=await metric('picks');await host.getByRole('img').click();await wait('picks',picks+1);
        assert.equal(await status.getAttribute('data-last-pick-callback'),'1');
        const requested=dimension==='2d'?'svg':'auto';
        await page.getByLabel('Requested backend').selectOption(requested);await wait('requested',requested);
        const effective=await status.getAttribute('data-effective');
        if(dimension==='2d'){
            assert.equal(effective,'svg');assert.equal(await host.locator('svg').count(),1);assert.equal(await initialSurface.evaluate(e=>e.isConnected),false);
        }else assert(['canvas','webgl'].includes(effective));
        assert.equal(await metric('ready'),initial,'Backend/callback props must retain viewport');
        assert.equal(await host.locator('canvas,svg').count(),1);
        await page.getByLabel('Render mode').selectOption('continuous');await wait('mode','continuous');
        await page.waitForFunction(()=>Number(document.getElementById('demo-status').dataset.updates)>=2);
        assert.equal(await status.getAttribute('data-last-update-callback'),'1');
        await page.getByLabel('Render mode').selectOption('demand');await wait('mode','demand');
        const ticks=await metric('updates');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        assert.equal(await metric('updates'),ticks,'Demand mode stopped update callback');
        assert.equal(await metric('ready'),initial,'Mode prop must retain viewport');
        await button('Reset').click();await wait('effective','canvas');
        const oldSurface=await host.getByRole('img').elementHandle();
        await button('Replace scene and camera').click();
        await page.waitForFunction(n=>Number(document.getElementById('demo-status').dataset.ready)>n,initial);
        const replaced=await metric('ready');assert.equal(await metric('disposed'),replaced-1);
        assert.equal(await oldSurface.evaluate(e=>e.isConnected),false);
        assert.equal(await host.locator('canvas,svg').count(),1);
        const labelSurface=await host.getByRole('img').elementHandle();
        await button('Change label').click();
        await page.waitForFunction(n=>Number(document.getElementById('demo-status').dataset.ready)>n,replaced);
        const finalReady=await metric('ready');assert.equal(await metric('disposed'),finalReady-1);
        assert.equal(await labelSurface.evaluate(e=>e.isConnected),false);
        assert.equal(await host.getByRole('img',{name:'React graphics fixture 1'}).count(),1);
        await page.setViewportSize({width:1024,height:768});
        await page.waitForFunction(()=>{const host=document.getElementById('demo-host'),canvas=host.querySelector('canvas');return canvas&&canvas.width>=host.clientWidth;});
        const finalSurface=await host.getByRole('img').elementHandle();
        await button('Unmount').click();await wait('mounted',false);
        assert.equal(await metric('disposed'),finalReady);assert.equal(await finalSurface.evaluate(e=>e.isConnected),false);
        assert.equal(await host.locator('canvas,svg').count(),0);assert.equal(await page.evaluate(()=>document.activeElement.id),'demo-mount');
        const afterUpdates=await metric('updates');await page.setViewportSize({width:375,height:768});
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        assert.equal(await stats.textContent(),'No active renderer');assert.equal(await metric('updates'),afterUpdates);await noErrors();
        await button('Mount').click();await mounted();const remountReady=await metric('ready');assert(remountReady>=2);
        await page.evaluate(()=>{
            sessionStorage.removeItem('vf-react-pagehide');
            window.addEventListener('pagehide',()=>{
                const s=document.getElementById('demo-status');
                sessionStorage.setItem('vf-react-pagehide',JSON.stringify({mounted:s.dataset.mounted,ready:s.dataset.ready,disposed:s.dataset.disposed,
                    surfaces:document.querySelectorAll('#demo-host canvas,#demo-host svg').length,error:document.getElementById('demo-error').textContent}));
            },{once:true});
        });
        await navigate('Start here');
        assert.deepEqual(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('vf-react-pagehide'))),{mounted:'false',ready:String(remountReady),disposed:String(remountReady),surfaces:0,error:''});
        await page.goBack({waitUntil:'load'});await assertRoute(name);
        assert.equal(await host.locator('canvas,svg').count(),0);await wait('mounted',false);await noErrors();
        observations.push({dimension,strictModeReady:initial,disposedBeforeActive:initial-1,readyAfterPropRecreation:finalReady,
            disposedAfterUnmount:finalReady,requested,effective,stableBackendModeCallbacks:true,latestCallbacks:true,picking:true,
            keyboardSelection:true,sceneCameraReplacement:true,labelReplacement:true,resize:true,unmount:true,remount:true,navigationCleanup:true});
    }
    return observations;
}
