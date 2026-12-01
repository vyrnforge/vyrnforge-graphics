import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';

const root=fileURLToPath(new URL('../',import.meta.url));
const repo=fileURLToPath(new URL('../../../',import.meta.url));
const sort=rows=>rows.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
export async function inspectBuiltApi(manifest){
    const roots=Object.values(manifest.exports).map(e=>path.resolve(root,e.types));
    const program=ts.createProgram(roots,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.NodeNext,moduleResolution:ts.ModuleResolutionKind.NodeNext,strict:true,noEmit:true,types:[]});
    const checker=program.getTypeChecker();
    const result=[];
    for(const [key,target] of Object.entries(manifest.exports)){
        const file=program.getSourceFile(path.resolve(root,target.types));
        assert(file,'Missing built declaration '+key);
        const mod=checker.getSymbolAtLocation(file);
        assert(mod,'Missing module '+key);
        const symbols=sort(checker.getExportsOfModule(mod).map(exported=>{
            const resolved=exported.flags&ts.SymbolFlags.Alias?checker.getAliasedSymbol(exported):exported;
            const declaration=resolved.declarations?.[0];
            assert(declaration,'Missing declaration for '+key+': '+exported.name);
            const rel=path.relative(path.join(root,'dist'),declaration.getSourceFile().fileName).split(path.sep).join('/');
            assert(!rel.startsWith('../')&&!path.isAbsolute(rel),'Public declaration escapes SDK: '+rel);
            const candidates=[path.join(root,'src',rel),path.join(root,'src',rel.replace(/\.d\.ts$/,'.ts'))];
            const origin=candidates.find(existsSync);
            assert(origin,'No source declaration for '+rel);
            return {name:exported.name,kind:resolved.flags&ts.SymbolFlags.Value?'runtime':'type-only',
                declaration:path.relative(repo,origin).split(path.sep).join('/'),declaredName:resolved.name};
        }));
        const runtime=await import(pathToFileURL(path.resolve(root,target.import)).href);
        assert.deepEqual(Object.keys(runtime).sort(),symbols.filter(s=>s.kind==='runtime').map(s=>s.name).sort(),'Runtime/declaration export disagreement: '+key);
        result.push({key,classification:['./2d','./3d','./react/2d','./react/3d'].includes(key)?'primary':'compatibility-retained',
            runtimeTarget:target.import,typeTarget:target.types,symbols});
    }
    return result;
}

export function validateInventory(inventory,manifest,actual){
    assert.equal(inventory.schema,'graphics-api-inventory-v1');
    assert(/^[a-f0-9]{40}$/.test(inventory.sourceBaseline));
    assert.equal(inventory.packageVersion,manifest.version);
    assert.equal(manifest.private,true);
    assert.deepEqual(inventory.entrypoints,actual,'API inventory differs from built declarations/runtime; review compatibility and update inventory explicitly');
}
