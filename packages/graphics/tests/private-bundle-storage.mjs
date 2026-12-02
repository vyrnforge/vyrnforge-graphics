/** Filesystem primitive; caller must independently validate operator scope and candidate identity.
 * Unit tests use only synthetic bytes in temporary directories, never retain an SDK. */
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
export async function writeExclusiveBundle(dir,bytes,manifest){
    // No overwrite even if an earlier operation was interrupted before the manifest.
    await mkdir(dir,{mode:0o700});
    await writeFile(path.join(dir,'candidate.tgz'),bytes,{flag:'wx',mode:0o600});
    await writeFile(path.join(dir,'manifest.json'),manifest,{flag:'wx',mode:0o600});
}
