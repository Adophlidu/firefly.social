import { describe, expect, it } from 'vitest';

import { isFloatingBridgeTimeout, shouldIgnoreError } from '#/helpers/shouldIgnoreError.js';

describe('shouldIgnoreError', () => {
    it('ignores substring patterns anywhere in the message', () => {
        expect(shouldIgnoreError('Uncaught AbortError: The operation was aborted.')).toBe(true);
        expect(shouldIgnoreError('Something failed: Script error.')).toBe(true);
    });

    it('ignores a wallet permission denial regardless of the site origin', () => {
        expect(shouldIgnoreError('Permission denied, approve firefly.social in Frame to continue')).toBe(true);
        expect(shouldIgnoreError('Permission denied, approve staging.firefly.land in Frame to continue')).toBe(true);
    });

    it('does not swallow unrelated permission errors', () => {
        expect(shouldIgnoreError('Permission denied')).toBe(false);
        expect(shouldIgnoreError('approve in Frame to continue')).toBe(false);
    });

    it('ignores the X in-app browser injected CONFIG script error', () => {
        expect(shouldIgnoreError("Can't find variable: CONFIG")).toBe(true);
        expect(shouldIgnoreError("Uncaught ReferenceError: Can't find variable: CONFIG")).toBe(true);
        // Chrome's wording for a genuinely missing global still reports.
        expect(shouldIgnoreError('CONFIG is not defined')).toBe(false);
    });

    it('ignores the wallet provider proxy invariant only for removeListener', () => {
        expect(
            shouldIgnoreError(
                "TypeError: 'get' on proxy: property 'removeListener' is a read-only and non-configurable data property on the proxy target but the proxy did not return its actual value",
            ),
        ).toBe(true);
        expect(
            shouldIgnoreError(
                "'get' on proxy: property 'request' is a read-only and non-configurable data property on the proxy target",
            ),
        ).toBe(false);
    });

    it('does not swallow generic messages near the extension signatures', () => {
        expect(shouldIgnoreError('(intermediate value).map is not a function')).toBe(false);
        expect(shouldIgnoreError("undefined is not an object (evaluating 'content.script')")).toBe(false);
        expect(shouldIgnoreError('runtime.sendMessage failed')).toBe(false);
    });

    it('reports unknown errors', () => {
        expect(shouldIgnoreError('Minified React error #418')).toBe(false);
    });
});

describe('isFloatingBridgeTimeout', () => {
    it('matches any iframe-bridge method timeout', () => {
        expect(isFloatingBridgeTimeout('[iframe-bridge] request evm_rpc timeout.')).toBe(true);
        expect(isFloatingBridgeTimeout('[iframe-bridge] request solana_rpc timeout.')).toBe(true);
    });

    it('does not match other bridge errors', () => {
        expect(isFloatingBridgeTimeout('[iframe-bridge] request evm_rpc failed.')).toBe(false);
        expect(isFloatingBridgeTimeout('request evm_rpc timeout.')).toBe(false);
    });
});
