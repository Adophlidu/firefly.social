'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import urlcat from 'urlcat';

import { useCopyText } from '#/hooks/useCopyText.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';

/** Copies the (shortened) share link of a profile page; `path` is the page's site-relative URL. */
export function ShareButton({ path, className }: { path: string; className?: string }) {
    const baseUrl = urlcat(SITE_URL, path);
    const longUrl = useShareUrl(baseUrl);
    const { isPending, register } = useShortShareUrl(longUrl);
    const [, handleCopy] = useCopyText(longUrl);
    return (
        <IconButton
            icon={ShareIcon}
            label={t`Share`}
            size="lg"
            loading={isPending}
            className={cn('text-main', className)}
            onClick={async () => {
                const resolvedUrl = await register();
                handleCopy(resolvedUrl);
            }}
        />
    );
}
