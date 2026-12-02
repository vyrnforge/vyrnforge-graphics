/** Internal teardown policy: ownership must be detached before invoking callbacks.
 * Attempt every action once, preserving the first thrown value (including undefined).
 * A failed destructor may have completed its side effect; do not retry blindly.
 */
export function releaseAll(actions) {
    let failed = false, first;
    for (const action of actions) {
        try { action(); }
        catch (error) { if (!failed) { failed = true; first = error; } }
    }
    if (failed) throw first;
}
