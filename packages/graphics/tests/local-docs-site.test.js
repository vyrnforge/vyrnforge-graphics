import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {renderMarkdown,resolveDocsLink,validateNativeInputs,checkSiteInventory,siteFiles} from './local-docs-site.mjs';
const repo=fileURLToPath(new URL('../../../',import.meta.url));
test('fixed Markdown subset escapes markup and validates local and source links',()=>{
    const pages=[{id:'start',path:'README.md'},{id:'api',path:'api/README.md'}],ctx={from:'docs/README.md',pages,repository:repo,checkoutSha:'a'.repeat(40)};
    const link=v=>resolveDocsLink(v,ctx);
    const output=renderMarkdown('# Test\n\n<script>alert(1)</script>\n- [API](api/README.md)\n| A | B |\n| --- | ---: |\n| **bold** | \x60code\x60 |',link);
    assert.match(output,/&lt;script&gt;/);assert.doesNotMatch(output,/<script>/);
    assert.match(output,/<a href="api.html">API<\/a>/);assert.match(output,/<strong>bold<\/strong>/);assert.match(output,/<code>code<\/code>/);
    assert.match(link('../README.md'),/\/blob\/a{40}\/README\.md$/);
    assert.throws(()=>link('../../escape'));assert.throws(()=>link('https://example.com/'));assert.throws(()=>link('javascript:alert'));
    assert.throws(()=>renderMarkdown('| A |\n| --- | --- |\n| B |',link));
});
test('native docs bundles require only their exact packed dimension and staged sources',()=>{
    const consumer=path.resolve('fixture-consumer'),installed=path.join(consumer,'node_modules','@vyrnforge','graphics');
    const inputs={'docs-source/native-2d.js':{},'docs-source/native-controller.js':{},'docs-source/docs-native-2d.ts':{},
        'node_modules/@vyrnforge/graphics/dist/2d/index.js':{},'node_modules/@vyrnforge/graphics/dist/shared/viewport.js':{}};
    const outputs={'native.js':{imports:[]}};
    assert.deepEqual(validateNativeInputs({inputs,outputs},consumer,installed,'2d'),['2d/index.js','shared/viewport.js']);
    for(const extra of ['node_modules/react/index.js','node_modules/@vyrnforge/graphics/dist/core.js','../src/2d/index.js','docs-source/other.js'])
        assert.throws(()=>validateNativeInputs({inputs:{...inputs,[extra]:{}},outputs},consumer,installed,'2d'));
    assert.throws(()=>validateNativeInputs({inputs,outputs:{'native.js':{imports:[{path:'react'}]}}},consumer,installed,'2d'));
    const missing={...inputs};delete missing['node_modules/@vyrnforge/graphics/dist/2d/index.js'];
    assert.throws(()=>validateNativeInputs({inputs:missing,outputs},consumer,installed,'2d'));
});
test('static docs output allowlist rejects additional or missing files',()=>{
    const files=siteFiles.map(path=>({path}));checkSiteInventory(files);
    assert.throws(()=>checkSiteInventory([...files,{path:'archive.tgz'}]));
    assert.throws(()=>checkSiteInventory(files.slice(1)));
});
