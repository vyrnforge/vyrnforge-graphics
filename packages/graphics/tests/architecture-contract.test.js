import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const candidate = {
    '.': 'index', './core': 'core', './rendering': 'rendering',
    './spatial': 'spatial', './advanced': 'advanced', './viewport': 'viewport',
    './web-component': 'web-component', './react': 'react',
    './2d': '2d/index', './3d': '3d/index',
    './react/2d': 'react/2d', './react/3d': 'react/3d',
};

function owner(file) {
    const stem = file.replace(/(?:\.d\.ts|\.ts|\.js)$/, '');
    if (stem.startsWith('2d/')) return '2d';
    if (stem.startsWith('3d/') || ['core','rendering','spatial','advanced','viewport'].includes(stem)) return '3d';
    if (stem.startsWith('shared/')) return 'shared';
    if (stem === 'react/2d') return 'react2d';
    if (stem === 'react/3d') return 'react3d';
    if (stem === 'react/view') return 'react-common';
    if (['index','web-component','react'].includes(stem)) return 'compat3d';
    assert.fail('Unclassified source owner: ' + file);
}

const allowed = {
    '2d': ['2d','shared'],
    '3d': ['3d','shared'],
    shared: ['shared'],
    react2d: ['2d','react-common','shared'],
    react3d: ['3d','react-common','shared'],
    'react-common': ['react-common','shared'],
    compat3d: ['3d','shared'],
};
const adapter = new Set(['react2d','react3d','react-common']);
function permits(from, to) { return allowed[from].includes(to); }
function permitsExternal(from, specifier) {
    return adapter.has(from) && (specifier === 'react' || specifier.startsWith('react/'));
}

function imports(file, source) {
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const edges = [];
    const add = (node, runtime) => {
        assert(node && ts.isStringLiteralLike(node), file + ': module reference must be a string literal');
        edges.push({ specifier: node.text, runtime });
    };
    function visit(node) {
        if (ts.isImportDeclaration(node)) add(node.moduleSpecifier, !node.importClause?.isTypeOnly);
        else if (ts.isExportDeclaration(node) && node.moduleSpecifier) add(node.moduleSpecifier, !node.isTypeOnly);
        else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
            add(node.moduleReference.expression, !node.isTypeOnly);
        } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) add(node.argument.literal, false);
        else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
            (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) add(node.arguments[0], true);
        ts.forEachChild(node, visit);
    }
    visit(ast);
    return edges;
}
function sourceFiles(directory = '') {
    return readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap(entry => {
        const file = path.posix.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(file);
        return /\.(?:js|ts)$/.test(file) ? [file] : [];
    });
}
function resolve(from, specifier, files, runtime = false) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier));
    const alternatives = target.endsWith('.js')
        ? [target, target.slice(0,-3) + '.ts', target.slice(0,-3) + '.d.ts']
        : [target];
    const found = alternatives.find(file => files.has(file) && (!runtime || !file.endsWith('.d.ts')));
    assert(found, from + ': unresolved source import ' + specifier);
    return found;
}
function assertAcyclic(graph) {
    const active = new Set(), done = new Set();
    function visit(file) {
        assert(!active.has(file), 'Runtime source dependency cycle: ' + [...active, file].join(' -> '));
        if (done.has(file)) return;
        active.add(file);
        for (const target of graph.get(file) ?? []) visit(target);
        active.delete(file);
        done.add(file);
    }
    for (const file of graph.keys()) visit(file);
}

test('candidate export keys and runtime/type targets remain explicit', () => {
    const expected = Object.fromEntries(Object.entries(candidate).map(([key, stem]) =>
        [key, { types: './dist/' + stem + '.d.ts', import: './dist/' + stem + '.js' }]));
    assert.deepEqual(manifest.exports, expected);
    assert.equal(manifest.type, 'module');
    assert.equal(manifest.main, expected['.'].import);
    assert.equal(manifest.types, expected['.'].types);
    assert.equal(manifest.sideEffects, false);
});

test('native, shared, adapter and compatibility source/declaration boundaries', () => {
    const files = new Set(sourceFiles());
    const graph = new Map();
    for (const file of files) {
        const from = owner(file);
        const targets = [];
        for (const edge of imports(file, readFileSync(path.join(root, file), 'utf8'))) {
            const { specifier, runtime } = edge;
            if (!specifier.startsWith('.')) {
                assert(permitsExternal(from, specifier), file + ': forbidden external import ' + specifier);
                continue;
            }
            const runtimeEdge = runtime && !file.endsWith('.d.ts');
            const target = resolve(file, specifier, files, runtimeEdge);
            assert(permits(from, owner(target)), file + ': forbidden dependency on ' + target);
            if (runtimeEdge) targets.push(target);
        }
        if (!file.endsWith('.d.ts')) graph.set(file, targets);
    }
    assertAcyclic(graph);
});

test('source policy detects representative forbidden edges and module references', () => {
    assert(!permits('2d','3d'));
    assert(!permits('3d','2d'));
    assert(!permits('shared','2d'));
    assert(!permits('3d','compat3d'));
    assert(!permits('react-common','3d'));
    assert(!permits('react2d','3d'));
    assert(!permitsExternal('2d','react'));
    assert(!permitsExternal('react2d','@vyrnforge/ui'));
    assert(permits('react3d','3d'));
    assert(permitsExternal('react-common','react'));
    assert.deepEqual(imports('fixture.ts', "import './a.js'; export * from './b.js'; import type { T } from './c.js'; type X = import('./d.js').X; const later = import('./e.js');"), [
        {specifier:'./a.js',runtime:true}, {specifier:'./b.js',runtime:true},
        {specifier:'./c.js',runtime:false}, {specifier:'./d.js',runtime:false}, {specifier:'./e.js',runtime:true},
    ]);
    assert.throws(() => imports('fixture.ts', 'import(variable)'), /string literal/);
    const files = new Set(['2d/types.d.ts', '2d/scene.js', 'react/view.ts']);
    assert.equal(resolve('2d/index.js', './types.js', files), '2d/types.d.ts');
    assert.equal(resolve('react/2d.ts', './view.js', files, true), 'react/view.ts');
    assert.throws(() => resolve('2d/index.js', './types.js', files, true), /unresolved source import/);
    assert.throws(() => resolve('2d/index.js', './missing.js', files), /unresolved source import/);
    assert.throws(() => assertAcyclic(new Map([['a',['b']],['b',['a']]])), /cycle/);
});
