import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';

/**
 * How long the iframe waits on the host's read. Long enough that a user
 * answering the first-run clipboard permission prompt is not raced into a
 * false failure; short enough that an unanswered read cannot hang the caller.
 */
const BRIDGE_READ_TIMEOUT_MS = 30_000;

/**
 * Reads the clipboard: the text on success (`''` when it is empty), or `null`
 * when it cannot be read (denied, unavailable, timed out) — callers report only
 * the `null` as a failure. Inside the Firefly iframe the read goes through the
 * host: Chrome never shows the clipboard-permission prompt for an
 * iframe-initiated `readText()`, while the host's read goes through the normal
 * prompt and is silent once granted (FW-8248).
 */
export async function readClipboardText(): Promise<string | null> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) return null;
    if (!isRunningInIframe()) {
        try {
            return await navigator.clipboard.readText();
        } catch {
            return null;
        }
    }

    try {
        const result = await iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_READ_CLIPBOARD,
            {},
            {
                timeoutMs: BRIDGE_READ_TIMEOUT_MS,
            },
        );
        return result?.text ?? null;
    } catch {
        return null;
    }
}
