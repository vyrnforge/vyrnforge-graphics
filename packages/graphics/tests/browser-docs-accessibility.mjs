import assert from 'node:assert/strict';

// Scoped DOM/name/keyboard evidence, not an accessibility-tree or WCAG audit.
export async function inspectRouteAccessibility(page,name,width){
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert((await page.title()).trim().length>0);
    for(const role of ['banner','main','contentinfo'])assert.equal(await page.getByRole(role).count(),1);
    assert.equal(await page.getByRole('navigation',{name:'Documentation'}).count(),1);
    const result=await page.evaluate(()=>{
        const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
        const labels=[...document.querySelectorAll('label[for]')];
        const controls=[...document.querySelectorAll('button,select')];
        const headings=[...document.querySelectorAll('main h1,main h2,main h3,main h4,main h5,main h6')].map(e=>Number(e.tagName[1]));
        return {uniqueIds:new Set(ids).size===ids.length,
            labelsValid:labels.every(l=>l.textContent.trim()&&document.getElementById(l.htmlFor)?.matches('select,button,input,textarea')),
            descriptionsValid:[...document.querySelectorAll('[aria-describedby],[aria-labelledby]')].every(e=>['aria-describedby','aria-labelledby'].every(a=>!e.hasAttribute(a)||e.getAttribute(a).split(/\s+/).every(id=>document.getElementById(id)?.textContent.trim()))),
            namedControls:controls.every(e=>e.tagName==='BUTTON'?e.textContent.trim():e.labels?.length&&[...e.labels].some(l=>l.textContent.trim())),
            headingOrder:headings[0]===1&&headings.slice(1).every((n,i)=>n<=headings[i]+1),
            positiveTabIndex:document.querySelectorAll('[tabindex]').length?[...document.querySelectorAll('[tabindex]')].some(e=>e.tabIndex>0):false};
    });
    assert(result.uniqueIds&&result.labelsValid&&result.descriptionsValid&&result.namedControls&&result.headingOrder&&!result.positiveTabIndex,JSON.stringify({name,width,...result}));
    return {route:name,width,...result,landmarks:true};
}
export async function exerciseKeyboardAccessibility({page,navigate}){
    const observations=[];
    for(const name of ['Native 2D','Native 3D','React 2D','React 3D']){
        await page.setViewportSize({width:375,height:768});await navigate(name);
        const btn=name=>page.getByRole('button',{name,exact:true});
        const host=page.locator('#demo-host'),status=page.locator('#demo-status');
        assert.equal(await btn('Mount').isEnabled(),true);
        assert.equal(await btn('Unmount').isDisabled(),true);
        assert.equal(await page.getByLabel('Requested backend').isDisabled(),true);
        await btn('Mount').focus();await page.keyboard.press('Enter');
        await page.waitForFunction(()=>document.getElementById('demo-status').dataset.mounted==='true');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'demo-unmount');
        const image=host.getByRole('img');assert.equal(await image.count(),1);
        assert((await image.getAttribute('aria-label')).trim().length>0);
        const selection=page.locator('#demo-selection');assert.equal(await selection.getAttribute('role'),'status');
        assert.equal(await status.getAttribute('role'),'status');
        assert.equal(await page.locator('#demo-error').getAttribute('role'),'alert');
        // Keyboard-only operation of native form controls, without pointer selection.
        await btn('Select object').focus();await page.keyboard.press('Space');
        assert.match(await selection.textContent(),/^Selected/);
        await btn('Clear selection').focus();await page.keyboard.press('Space');
        assert.equal(await selection.textContent(),'No selection');
        // A real Tab from an enabled button to the adjacent Reset button.
        await btn(name.endsWith('2D')?'Move circle':'Rotate box').focus();await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'demo-reset');
        assert(await page.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e);return e.matches(':focus-visible')&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2;}),'Missing keyboard focus indicator');
        await page.keyboard.press('Enter');
        await btn('Unmount').focus();await page.keyboard.press('Enter');
        assert.equal(await status.getAttribute('data-mounted'),'false');assert.equal(await host.getByRole('img').count(),0);
        assert.equal(await page.evaluate(()=>document.activeElement.id),'demo-mount');
        assert.equal(await btn('Unmount').isDisabled(),true);
        assert.equal(await page.getByLabel('Requested backend').isDisabled(),true);
        observations.push({route:name,keyboardMount:true,focusTransfer:true,namedSurface:true,statusAndAlertRoles:true,keyboardSelection:true,tabOrder:true,focusIndicator:true,keyboardReset:true,keyboardUnmount:true,focusReturn:true,disabledControls:true});
    }
    await navigate('API inventory');
    const detail=page.locator('main details').first(),summary=detail.locator('summary');
    await summary.focus();await page.keyboard.press('Enter');
    assert.equal(await detail.getAttribute('open'),'');
    await page.keyboard.press('Enter');assert.equal(await detail.getAttribute('open'),null);
    return {fixtures:observations,referenceDisclosureKeyboard:true};
}
