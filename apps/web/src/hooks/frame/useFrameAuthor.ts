import { Source } from '@dimensiondev/enums';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { useQuery } from '@tanstack/react-query';

import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { verifyFrameAccountAssociation } from '#/helpers/verifyFrameAccountAssociation.js';
import { custodyOf } from '#/providers/warpcast/custodyOf.js';
import type { FrameV2 } from '#/types/frame.js';

/**
 * The profile behind the manifest's account association, or null until the
 * association verifies: the header alone is site-supplied, so the author is
 * shown only once its signature recovers to the claimed fid's custody address
 * for the domain the manifest was fetched from (the frame page's host).
 */
export function useFrameAuthor(frame: FrameV2 | undefined) {
    const association = frame?.x_manifest?.accountAssociation;
    const domain = frame?.x_url ? parseUrl(frame.x_url)?.hostname : undefined;

    return useQuery({
        enabled: !!association && !!domain,
        queryKey: ['frame-author', domain, association?.header, association?.payload, association?.signature],
        queryFn: async () => {
            if (!association || !domain) return null;
            const fid = await verifyFrameAccountAssociation(association, domain, custodyOf);
            if (!fid) return null;
            const provider = resolveSocialMediaProvider(Source.Farcaster);
            return provider.getProfileById(`${fid}`, true);
        },
    });
}
