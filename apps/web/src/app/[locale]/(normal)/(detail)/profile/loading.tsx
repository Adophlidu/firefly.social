import { Loading } from '@dimensiondev/ui/Loading';
import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';
import { Trans } from '@lingui/react/macro';

import { ProfileSwitchFallback } from '#/components/Profile/ProfileSwitchFallback.js';

export default function ProfileLoading() {
    return (
        <div className="flex w-full flex-col items-center">
            <ProfileSwitchFallback
                className="w-full"
                idle={
                    <>
                        <div className="sticky top-[var(--mobile-header-offset,54px)] z-20 flex w-full flex-col bg-primaryBottom md:top-0">
                            <TimelineTitle title={<Trans>Profile</Trans>} />
                        </div>
                        <Loading className="w-full" />
                    </>
                }
            />
        </div>
    );
}
