import { joinGroup as joinLensGroup } from '@lens-protocol/client/actions';

import { safeEvmAddress } from '@/helpers/safeEvmAddress.js';
import { fireflyLensSessionClientHolder } from '@/providers/firefly-lens/LensSessionClientHolder.js';
import { ensureLensResult } from '@/providers/lens/ensureLensResult.js';
import { handleOperationWithLensChain } from '@/providers/lens/handleOperationWithLensChain.js';
import type { Channel } from '@/providers/types/SocialMedia.js';

/** Mirrors `joinLensChannel.ts` — joins via the Firefly Social Account's own session client. */
export async function joinFireflyLensChannel(channel: Channel): Promise<boolean> {
    const result = await ensureLensResult(
        joinLensGroup(fireflyLensSessionClientHolder.sessionClient, {
            group: safeEvmAddress(channel.id),
        }),
    );
    await handleOperationWithLensChain(result, true, fireflyLensSessionClientHolder.sessionClient);
    return true;
}
