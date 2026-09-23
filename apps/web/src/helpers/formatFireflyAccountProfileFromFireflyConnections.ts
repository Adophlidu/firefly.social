import { Source } from '@dimensiondev/enums';
import type { FireflyAccountProfile } from '@dimensiondev/types/firefly';

import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import type { FireflyConnection } from '#/providers/types/Firefly.js';

export function formatFireflyAccountProfileFromFireflyConnections(
    fireflyConnections: FireflyConnection[],
    useDefaultAvatar = true,
): FireflyAccountProfile | null {
    const connection = fireflyConnections.find((x) => x.connected && x.uid);
    if (!connection) return null;
    const uid = connection.uid!;
    return {
        displayName: connection?.displayName ?? null,
        avatar: connection?.avatar ?? (useDefaultAvatar ? getStampAvatarByProfileId(Source.Firefly, uid) : null),
        uid,
    };
}
