import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repository=fileURLToPath(new URL('../../../',import.meta.url));
const read=file=>readFileSync(path.join(repository,file),'utf8');
const json=file=>JSON.parse(read(file));
const manifest=json('packages/graphics/package.json');

test('private candidate and version-intent configuration prohibit ordinary distribution',()=>{
    assert.equal(json('package.json').private,true);
    assert.equal(manifest.private,true);
    assert.equal(manifest.license,'SEE LICENSE IN LICENSE');
    assert.deepEqual(manifest.files,['dist','README.md','docs','LICENSE']);
    const config=json('.changeset/config.json');
    assert.equal(config.access,'restricted');
    assert.equal(config.baseBranch,'main');
    assert.equal(config.privatePackages.tag,false);
    for(const file of ['package.json','packages/graphics/package.json']){
        const scripts=json(file).scripts;
        for(const [name,command] of Object.entries(scripts)){
            assert(!/^(?:prepublish|publish|postpublish|release|deploy)(?::|$)/i.test(name),file+': '+name);
            assert(!/\b(?:npm|pnpm|yarn|changeset(?:s)?)\s+(?:publish|deploy)\b|\bgh\s+release\s+create\b|\bgit\s+push\b/i.test(command),file+': '+command);
        }
    }
});
test('validation workflow retains scoped read-only, pinned-action and fail-closed invariants',()=>{
    assert.deepEqual(readdirSync(path.join(repository,'.github/workflows')).sort(),['ci.yml']);
    const workflow=read('.github/workflows/ci.yml'),install=read('.github/actions/validation-dependencies/action.yml');
    assert.match(workflow,/^permissions:\r?\n  contents: read\r?$/m);
    assert.equal((workflow.match(/^\s*permissions:/gm)??[]).length,1);
    assert.equal((workflow.match(/^\s*runs-on: ubuntu-latest\r?$/gm)??[]).length,3);
    assert.match(workflow,/^  pull_request:\r?$/m);
    assert.match(workflow,/^  push:\r?\n    branches: \[main\]\r?$/m);
    assert.doesNotMatch(workflow,/pull_request_target|workflow_run:|secrets\.|id-token:|contents: write|pages:|self-hosted/);
    for(const source of [workflow,install]){
        for(const m of source.matchAll(/^\s*-?\s*uses:\s*(\S+)\s*$/gm)){
            assert(/^(?:actions\/(?:checkout|setup-node)@[a-f0-9]{40}|\.\/\.github\/actions\/validation-dependencies)$/.test(m[1]),'Unexpected action: '+m[1]);
        }
        assert.doesNotMatch(source,/\b(?:npm|pnpm|yarn|changeset(?:s)?)\s+(?:publish|deploy)\b|\bgh\s+release\s+create\b|\bgit\s+push\b/);
    }
    assert.equal((workflow.match(/persist-credentials: false/g)??[]).length,3);
    assert.equal((workflow.match(/^\s*runs-on: windows-latest\r?$/gm)??[]).length,1);
    assert.match(workflow,/windows-candidate:\s*\r?\n\s*name: Private candidate \(Windows\)\s*\r?\n\s*runs-on: windows-latest/);
    assert.match(workflow,/name: Verify private candidate without browser installation\s*\r?\n\s*run: pnpm verify:candidate\s*\r?\n\s*env:\s*\r?\n\s*CI: 'false'\s*\r?\n\s*NODE_OPTIONS: --throw-deprecation/);
    assert.match(workflow,/matrix:\s*\r?\n\s*browser: \[firefox, webkit\]/);
    assert.match(workflow,/run: pnpm verify:candidate/);
    assert.match(workflow,/run: node tooling\/verify-boundaries\.mjs/);
    assert.match(workflow,/run: pnpm test:browser/);
    assert.match(workflow,/pack_sha256: \$\{\{ steps\.pack\.outputs\.pack_sha256 \}\}/);
    assert.match(workflow,/name: Browser conformance \(\$\{\{ matrix\.browser \}\}\)\r?\n    needs: candidate/);
    assert.match(workflow,/VF_EXPECTED_PACK_SHA256: \$\{\{ needs\.candidate\.outputs\.pack_sha256 \}\}/);
    assert.doesNotMatch(workflow,/upload-artifact|download-artifact|actions\/cache/);
    assert.match(workflow,/ci-gate:\s*\r?\n\s*name: ci-gate\s*\r?\n\s*if: always\(\)\s*\r?\n\s*needs: \[candidate, browser, windows-candidate\]/);
    assert.match(workflow,/test "\$CANDIDATE" = success/);
    assert.match(workflow,/test "\$BROWSER" = success/);
    assert.match(workflow,/test "\$WINDOWS" = success/);
    assert.match(workflow,/test "\$LINUX_TREE" = "\$WINDOWS_TREE"/);
    assert.match(workflow,/test "\$LINUX_DIST" = "\$WINDOWS_DIST"/);
    assert.match(workflow,/LINUX_TREE: \$\{\{ needs\.candidate\.outputs\.package_tree_sha256 \}\}/);
    assert.match(workflow,/WINDOWS_TREE: \$\{\{ needs\.windows-candidate\.outputs\.package_tree_sha256 \}\}/);
    assert.match(workflow,/LINUX_DIST: \$\{\{ needs\.candidate\.outputs\.dist_sha256 \}\}/);
    assert.match(workflow,/WINDOWS_DIST: \$\{\{ needs\.windows-candidate\.outputs\.dist_sha256 \}\}/);
    assert.match(workflow,/run: node tooling\/registry-audit\.mjs/);
    assert.match(workflow,/VF_EXPECTED_DOCS_SHA256: \$\{\{ needs\.candidate\.outputs\.docs_sha256 \}\}/);
    assert.match(workflow,/LINUX_DOCS: \$\{\{ needs\.candidate\.outputs\.docs_sha256 \}\}/);
    assert.match(workflow,/WINDOWS_DOCS: \$\{\{ needs\.windows-candidate\.outputs\.docs_sha256 \}\}/);
    assert.match(workflow,/test "\$LINUX_DOCS" = "\$WINDOWS_DOCS"/);
    assert.match(workflow,/WINDOWS: \$\{\{ needs\.windows-candidate\.result \}\}/);
    assert.match(install,/node-version-file: \.node-version/);
    assert.match(install,/pnpm install --frozen-lockfile --ignore-scripts/);
    assert(existsSync(path.join(repository,'pnpm-lock.yaml')));
    assert.match(read('.node-version').trim(),/^\d+\.\d+\.\d+$/);
    assert.match(json('package.json').packageManager,/^pnpm@\d+\.\d+\.\d+$/);
});
test('current docs link to tracked surfaces and match candidate version and entrypoints',()=>{
    const documents=['README.md','MIGRATION.md','HANDOFF.md','standards/README.md','packages/graphics/README.md','packages/graphics/docs/CURRENT-CANDIDATE.md'];
    for(const file of documents){
        for(const match of read(file).matchAll(/\]\(([^)\s]+)\)/g)){
            const link=match[1];
            if(/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(link))continue;
            const target=path.resolve(repository,path.dirname(file),link.split('#')[0]);
            assert(target.startsWith(path.resolve(repository)+path.sep),file+': link escapes repository');
            assert(existsSync(target),file+': missing link '+link);
        }
    }
    const register=read('standards/README.md');
    for(let i=1;i<=11;i++){
        const id='VG-'+String(i).padStart(2,'0');
        assert(register.includes('['+id+']('+id+'.md)'),'Missing standard register link: '+id);
        assert(existsSync(path.join(repository,'standards',id+'.md')));
    }
    for(const file of ['packages/graphics/README.md','packages/graphics/docs/CURRENT-CANDIDATE.md']){
        const content=read(file);
        assert(content.includes(manifest.version),file+': missing candidate version');
        for(const key of ['./2d','./3d','./react/2d','./react/3d']){
            assert(manifest.exports[key],key+' missing manifest export');
            assert(content.includes(manifest.name+'/'+key.slice(2)),file+': '+key);
        }
    }
    for(const file of ['network2d.html','vector2d.html','tilemap.html','index.html','performance2d.html','react-3d.tsx','react-performance.tsx']){
        assert(existsSync(path.join(repository,'packages/graphics/examples',file)));
    }
});

test('Playwright has a single package owner and locked tested version',()=>{
    assert(!Object.hasOwn(json('package.json').devDependencies,'@playwright/test'));
    assert.equal(manifest.devDependencies['@playwright/test'],'1.65.1');
    const lock=read('pnpm-lock.yaml');
    assert.equal((lock.match(/^      '@playwright\/test':\r?$/gm)??[]).length,1);
    assert.match(lock,/^      '@playwright\/test':\r?\n        specifier: 1\.65\.1\r?\n        version: 1\.65\.1\r?$/m);
    assert.doesNotMatch(lock,/^  (?:'@playwright\/test|playwright(?:-core)?)@1\.64\.1'?:/m);
});

test('standalone workspace and lock exclude sibling UI packages and historical archive',()=>{
    const workspace=read('pnpm-workspace.yaml');
    assert.match(workspace,/^packages:\r?\n  - packages\/graphics\r?\n?$/);
    const lock=read('pnpm-lock.yaml');
    const importers=[...lock.matchAll(/^importers:\r?\n([\s\S]*?)(?=^\S|$(?![\s\S]))/gm)]
        .map(m=>[...m[1].matchAll(/^  ([^\s].*):\r?$/gm)].map(entry=>entry[1]));
    assert.deepEqual(importers,[['.'],['.','packages/graphics']]);
    assert.doesNotMatch(lock,/@vyrnforge\/|\b(?:workspace|link|file):[^\s]/);
    for(const file of ['package.json','packages/graphics/package.json']){
        const pkg=json(file);
        for(const field of ['dependencies','devDependencies','optionalDependencies','peerDependencies']){
            for(const [name,specifier] of Object.entries(pkg[field]??{})){
                assert(!name.startsWith('@vyrnforge/'),file+': unexpected sibling dependency '+name);
                assert(!/^(?:workspace|link|file):/.test(specifier),file+': unexpected local dependency '+name);
            }
        }
    }
    assert(existsSync(path.join(repository,'migration/ui-graphics-snapshot/README.md')));
    assert.deepEqual(manifest.files,['dist','README.md','docs','LICENSE']);
});
