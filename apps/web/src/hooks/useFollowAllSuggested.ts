'use client';

import { t } from '@lingui/core/macro';
import { useMutation } from '@tanstack/react-query';

import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { captureProfileActionEvent } from '#/providers/telemetry/captureProfileActionEvent.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

/**
 * Follow all of `profiles` at once. Each follow goes through the provider, so the follow-status
 * cache patches and the per-source follow events fire as they do for a single Follow button.
 */
export function useFollowAllSuggested() {
    return useMutation({
        mutationFn: async (profiles: Profile[]) => {
            const results = await Promise.allSettled(
                profiles.map(async (profile) => {
                    await resolveSocialMediaProvider(profile.source).follow(profile.profileId);
                    await captureProfileActionEvent('follow', profile);
                }),
            );
            return {
                followed: results.filter((x) => x.status === 'fulfilled').length,
                total: profiles.length,
            };
        },
        onSuccess: ({ followed, total }) => {
            if (followed === total) {
                enqueueSuccessMessage(t`Followed ${String(followed)} accounts.`);
                return;
            }
            enqueueSuccessMessage(t`Followed ${String(followed)} of ${String(total)}. Try the rest again.`);
        },
    });
}
