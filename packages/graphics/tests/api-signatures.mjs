/** Enumerate exact packed declaration signatures, not inferred behavioral guarantees. */
import assert from 'node:assert/strict';
import path from 'node:path';
import ts from 'typescript';

const posix=p=>p.split(path.sep).join('/');
const text=node=>node.getText().replaceAll('\r\n','\n').trim();
const publicMember=node=>!node.modifiers?.some(m=>m.kind===ts.SyntaxKind.PrivateKeyword||m.kind===ts.SyntaxKind.ProtectedKeyword)&&!(node.name&&ts.isPrivateIdentifier(node.name));
function describe(node){
    if(ts.isClassDeclaration(node)||ts.isInterfaceDeclaration(node)){
        const raw=node.getSourceFile().text;
        // NodeArray.pos is immediately after the opening brace.
        return {signature:raw.slice(node.getStart(),node.members.pos).trimEnd()+'\n'+node.members.filter(publicMember).map(m=>'    '+text(m)).join('\n')+'\n}',
            members:node.members.filter(publicMember).map(text)};
    }
    return {signature:text(node),members:[]};
}
export function packedSignatures(installed,manifest,inventory){
    const roots=Object.values(manifest.exports).map(e=>path.resolve(installed,e.types));
    const program=ts.createProgram(roots,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.NodeNext,moduleResolution:ts.ModuleResolutionKind.NodeNext,strict:true,noEmit:true,types:[]});
    const checker=program.getTypeChecker(),byOrigin=new Map();
    assert.deepEqual(inventory.entrypoints.map(e=>e.key),Object.keys(manifest.exports));
    for(const entry of inventory.entrypoints){
        const file=program.getSourceFile(path.resolve(installed,manifest.exports[entry.key].types));
        assert(file,'Missing packed declarations');
        const mod=checker.getSymbolAtLocation(file);assert(mod);
        const exports=checker.getExportsOfModule(mod);
        assert.deepEqual(exports.map(s=>s.name).sort(),entry.symbols.map(s=>s.name).sort());
        for(const record of entry.symbols){
            const exported=exports.find(s=>s.name===record.name);
            const resolved=exported.flags&ts.SymbolFlags.Alias?checker.getAliasedSymbol(exported):exported;
            assert.equal(resolved.name,record.declaredName);
            assert.equal(resolved.flags&ts.SymbolFlags.Value?'runtime':'type-only',record.kind);
            const declarations=resolved.declarations??[];assert(declarations.length);
            const relative=posix(path.relative(path.join(installed,'dist'),declarations[0].getSourceFile().fileName));
            assert(!relative.startsWith('../')&&!path.isAbsolute(relative));
            assert.equal(relative,record.declaration.replace(/^packages\/graphics\/src\//,'').replace(/(?<!\.d)\.ts$/,'.d.ts'),'Declaration provenance mismatch');
            const key=record.declaration+':'+record.declaredName;
            if(!byOrigin.has(key))byOrigin.set(key,{declaredName:record.declaredName,kind:record.kind,source:record.declaration,
                packedDeclaration:'dist/'+relative,exposures:[],declarations:declarations.map(describe)});
            byOrigin.get(key).exposures.push({entrypoint:entry.key,name:record.name});
        }
    }
    // Supporting types appear in emitted React declarations but are not public subpaths.
    const view=program.getSourceFile(path.join(installed,'dist/react/view.d.ts'));
    assert(view,'Missing packed React support declarations');
    const support=view.statements.filter(n=>n.name&&['RenderMode','ViewportContract','ViewportConfig','GraphicsViewProps'].includes(n.name.text))
        .map(n=>({name:n.name.text,...describe(n)}));
    assert.equal(support.length,4);
    const symbols=[...byOrigin.values()].sort((a,b)=>{const x=a.source+':'+a.declaredName,y=b.source+':'+b.declaredName;return x<y?-1:x>y?1:0;});
    assert.equal(symbols.reduce((n,s)=>n+s.exposures.length,0),inventory.entrypoints.reduce((n,e)=>n+e.symbols.length,0));
    return {schema:'graphics-api-signatures-v1',packageVersion:manifest.version,scope:'Packed declaration syntax, declared public members and inheritance references; not semantic compatibility or support qualification',
        symbols,support};
}
