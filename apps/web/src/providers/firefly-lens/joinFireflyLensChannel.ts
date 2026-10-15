import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { joinFireflyLensGroupDirect } from '#/providers/firefly-lens/fireflyLensGroupActionApi.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

/** Mirrors `joinLensChannel.ts` — joins via the Firefly Social Account's own session client. */
export async function joinFireflyLensChannel(channel: Channel): Promise<boolean> {
    await joinFireflyLensGroupDirect(safeEvmAddress(channel.id));
    return true;
}
