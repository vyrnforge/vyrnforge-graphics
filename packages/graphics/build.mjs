import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
await rm(dist, { recursive: true, force: true });
async function copyNative(relative = '') {
    const source = path.join(root, 'src', relative);
    const target = path.join(dist, relative);
    await mkdir(target, { recursive: true });
    for (const entry of await readdir(source, { withFileTypes: true })) {
        if (entry.isDirectory()) await copyNative(path.join(relative, entry.name));
        else if (entry.name.endsWith('.js') || entry.name.endsWith('.d.ts')) {
            await cp(path.join(source, entry.name), path.join(target, entry.name));
        }
    }
}
try {
    await copyNative();
    const result = spawnSync(process.execPath, [
        require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json'
    ], { cwd: root, stdio: 'inherit' });
    if (result.error || result.status !== 0) throw result.error ?? new Error('TypeScript build failed');
} catch (error) {
    await rm(dist, { recursive: true, force: true });
    throw error;
}
