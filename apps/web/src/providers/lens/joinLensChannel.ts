import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { joinLensGroupDirect } from '#/providers/lens/lensGroupActionApi.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export async function joinLensChannel(channel: Channel): Promise<boolean> {
    await joinLensGroupDirect(safeEvmAddress(channel.id));
    return true;
}
