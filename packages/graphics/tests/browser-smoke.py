from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    b=p.chromium.launch(headless=True)
    page=b.new_page(viewport={'width':1440,'height':900}); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content((Path(__file__).resolve().parents[1] / 'examples/standalone.html').read_text());page.wait_for_function("Number(document.querySelector('#frames').textContent)>0",timeout=15000)
    print('initial',page.locator('#actual').inner_text(),page.locator('#frames').inner_text()); page.wait_for_timeout(300); n=int(page.locator('#frames').inner_text()); page.wait_for_timeout(400);assert int(page.locator('#frames').inner_text())==n
    page.select_option('#objects','Sample 3');page.wait_for_timeout(200);assert page.locator('#selected').inner_text()=='Sample 3';assert int(page.locator('#frames').inner_text())>n
    page.click('#play');page.wait_for_timeout(500); n=int(page.locator('#frames').inner_text()); page.wait_for_timeout(500);assert int(page.locator('#frames').inner_text())>n
    page.click('#play');page.wait_for_timeout(300);n=int(page.locator('#frames').inner_text());page.wait_for_timeout(300);assert int(page.locator('#frames').inner_text())==n
    page.click('#mount');assert page.locator('#stage canvas').count()==0;page.click('#mount');page.wait_for_timeout(350);assert page.locator('#stage canvas').count()==1
    page.select_option('#backend','webgl');page.wait_for_timeout(500);assert page.locator('#stage canvas').count()==1
    page.select_option('#backend','canvas');page.wait_for_timeout(300);assert page.locator('#actual').inner_text()=='Canvas 2D'
    page.select_option('#objects','Sample 3');page.screenshot(path=str(Path(__file__).resolve().parents[1] / 'examples/preview.png'));print('errors',errors,'frames',page.locator('#frames').inner_text());assert not errors
    result=page.evaluate("""async () => {
        const {defineGraphicsElement}=await import('vf/web-component.js');
        const {SceneNode,Camera3D,Mesh,Geometry}=await import('vf/index.js');
        const C=defineGraphicsElement('vf-test-viewport');
        const el=new C();el.style.cssText='display:block;width:240px;height:180px';
        const scene=new SceneNode('test');scene.add(new Mesh('cube',Geometry.box()));
        el.configuration={scene,camera:new Camera3D(),backend:'canvas'};document.body.append(el);
        const first=el.viewport;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const rendered=first.stats?.triangles>0;el.remove();const disposed=first.disposed&&el.querySelectorAll('canvas').length===0;
        document.body.append(el);const remounted=el.viewport!==first&&el.viewport.scene===scene;el.remove();
        return {rendered,disposed,remounted};
    }""");print('web component',result);assert all(result.values())
    assert not errors
    b.close()
