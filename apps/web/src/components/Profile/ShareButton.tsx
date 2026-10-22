'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { t } from '@lingui/core/macro';
import urlcat from 'urlcat';

import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { useCopyText } from '#/hooks/useCopyText.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export function ShareButton({ profile }: { profile: Profile }) {
    const baseUrl = urlcat(SITE_URL, getProfileUrl(profile));
    const longUrl = useShareUrl(baseUrl);
    const { isPending, register } = useShortShareUrl(longUrl);
    const [, handleCopy] = useCopyText(longUrl);
    return (
        <IconButton
            icon={ShareIcon}
            label={t`Share`}
            loading={isPending}
            className="bg-lightBg text-second hover:bg-bg active:bg-bg active:opacity-50 md:hover:opacity-60"
            onClick={async () => {
                const resolvedUrl = await register();
                handleCopy(resolvedUrl);
            }}
        />
    );
}
