import FireflyLogo from '@dimensiondev/assets/firefly.round.svg';
import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { cn } from '@dimensiondev/utils/cn';
import { resolveValue } from '@dimensiondev/utils/resolveValue';

import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';

export function SourceIcon({
    source,
    size,
    danger = false,
    square = false,
    active = false,
    isMPC = false,
}: {
    source: ProfilePageSource;
    size: number;
    danger?: boolean;
    square?: boolean;
    active?: boolean;
    isMPC?: boolean;
}) {
    if (danger)
        return <AlertCircleIcon variant="filled" color="#ff3545" width={size} height={size} className="shrink-0" />;
    size = square ? size - 2 : size;
    const icon = resolveValue(() => {
        if (source === Source.Wallet || source === Source.WalletMix) {
            if (isMPC) return <FireflyLogo width={size} height={size} className="shrink-0" />;
            return <WalletIcon width={size} height={size} className="shrink-0" />;
        }
        return <SocialSourceIcon source={source} size={size} className="shrink-0" mono />;
    });
    return square ? (
        <span
            className={cn(
                'inline-flex shrink-0 items-center justify-center rounded duration-100',
                active
                    ? 'outline outline-[0.5px] outline-current'
                    : 'bg-main text-primaryBottom group-hover:bg-transparent group-hover:text-inherit group-hover:outline group-hover:outline-[0.5px] group-hover:outline-current',
            )}
            style={{ width: `${size + 2}px`, height: `${size + 2}px` }}
        >
            {icon}
        </span>
    ) : (
        icon
    );
}
