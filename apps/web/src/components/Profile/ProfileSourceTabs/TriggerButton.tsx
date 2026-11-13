import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import { Source } from '@dimensiondev/enums';
import type { FireflyIdentity, FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';

import { Link } from '#/components/Link.js';
import { SourceIcon } from '#/components/Profile/ProfileSourceTabs/SourceIcon.js';
import { isActiveSourceGroup } from '#/components/Profile/ProfileSourceTabs/useProfileSourceGroups.js';
import { getFireflyProfileHandle } from '#/helpers/getFireflyProfileHandle.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isMPCWallet } from '#/helpers/isMPCWallet.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { captureProfileAccountClickSimple } from '#/providers/telemetry/captureProfileAccountEvent.js';
import { captureProfileChangeAccountClick } from '#/providers/telemetry/captureProfileActionEvent.js';

function triggerClassName(active: boolean) {
    return cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-lg border duration-100',
        active ? 'border-main bg-main text-primaryBottom' : 'border-line bg-primaryBottom text-main hover:bg-lightBg',
    );
}

/** The Firefly account tab; shown only when the profile is linked to a Firefly account. */
export function FireflyTriggerButton({
    uid,
    identity,
    onClick,
}: {
    uid: string;
    identity: FireflyIdentity;
    onClick?: () => void;
}) {
    const active = identity.source === Source.Firefly;
    return (
        <Tooltip content="Firefly" placement="top">
            <Link
                href={getFireflyProfileUrl(uid)}
                aria-label="Firefly"
                aria-current={active ? 'page' : undefined}
                className={triggerClassName(active)}
                onClick={onClick}
            >
                <FireflyMonochromeIcon width={18} height={18} className="shrink-0" />
            </Link>
        </Tooltip>
    );
}

export function TriggerButton({
    profile,
    identity,
    onClick,
}: {
    profile: Pick<FireflyProfile, 'identity' | 'displayName' | '__origin__'>;
    identity: FireflyIdentity;
    onClick?: () => void;
}) {
    const source = profile.identity.source;
    if (!isProfilePageSource(source)) return null;

    const origin = profile.__origin__ as WalletProfile | undefined;
    const isMPC = !!origin && isMPCWallet(origin);
    const active = isActiveSourceGroup(source, identity);

    return (
        <Tooltip content={profile.displayName} placement="top" disabled={!profile.displayName}>
            <Link
                href={getProfileUrl({
                    source,
                    profileId: profile.identity.id,
                    handle: getFireflyProfileHandle(profile),
                })}
                aria-label={profile.displayName || source}
                aria-current={active ? 'page' : undefined}
                className={triggerClassName(active)}
                onClick={() => {
                    onClick?.();
                    captureProfileChangeAccountClick(source, identity.id);
                    captureProfileAccountClickSimple(source, profile.identity.id, profile.displayName || '');
                }}
            >
                <SourceIcon source={source} size={18} isMPC={isMPC} />
            </Link>
        </Tooltip>
    );
}
