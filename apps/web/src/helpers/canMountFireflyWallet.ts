import { Agent } from '@dimensiondev/enums';

/**
 * Whether the layout mounts the Firefly Wallet drawer at all (`AppWalletService`): never in the
 * native app's webview, and never in the whiteboard route group (signup, frame, login and other
 * callbacks). `segments` are the root's selected layout segments.
 */
export function canMountFireflyWallet(agent: Agent | null, segments: readonly string[]) {
    return agent !== Agent.FireflyApp && segments[0] !== '(whiteboard)';
}
