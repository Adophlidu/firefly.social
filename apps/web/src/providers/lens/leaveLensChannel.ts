import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { leaveLensGroupDirect } from '#/providers/lens/lensGroupActionApi.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export async function leaveLensChannel(channel: Channel): Promise<boolean> {
    await leaveLensGroupDirect(safeEvmAddress(channel.id));
    return true;
}
