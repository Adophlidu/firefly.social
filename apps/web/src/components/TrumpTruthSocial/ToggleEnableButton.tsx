'use client';

import { useRouter } from '@bprogress/next';
import { ExploreSwitchType } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useHover } from '@dimensiondev/hooks/useHover';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useLayoutEffect, useRef } from 'react';

import { SourceTab } from '#/components/SourceTabs/SourceTab.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { Link } from '#/esm/Link.js';
import { useExploreDataSwitchConfig } from '#/hooks/useExploreDataSwitchConfig.js';

interface ToggleEnableButtonProps {
    className?: string;
    isActive: boolean;
    replaceUrl?: string;
    link: string;
    inProfile?: boolean;
}

export const ToggleEnableButton = memo<ToggleEnableButtonProps>(function ToggleEnableButton({
    className,
    isActive,
    replaceUrl,
    inProfile,
    link,
}) {
    const { status, toggleSwitch } = useExploreDataSwitchConfig(ExploreSwitchType.TruthSocial, true);
    const router = useRouter();

    const spanRef = useRef<HTMLSpanElement>(null!);
    const isHover = useHover(spanRef);

    const [{ loading }, handleClick] = useAsyncFn(async () => {
        const confirmed = await openAndWaitForCloseConfirmModal({
            title: <Trans>Remove Truth Social</Trans>,
            variant: 'normal',
            enableCloseButton: false,
            enableCancelButton: true,
            content: (
                <div className="text-main">
                    <Trans>
                        You can turn it back on anytime in{' '}
                        <Link className="text-highlight" href={'/settings/preference'}>
                            Settings &gt; Content preference
                        </Link>
                    </Trans>
                </div>
            ),
        });
        if (!confirmed) return;

        if (isActive && replaceUrl) {
            router.replace(replaceUrl);
        }

        await toggleSwitch(false);
    }, [isActive, replaceUrl, router, toggleSwitch]);

    useLayoutEffect(() => {
        if (isActive && spanRef.current) {
            spanRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
    }, [isActive]);

    if (!status) return null;

    return (
        <span className="relative" ref={spanRef}>
            <SourceTab
                className={cn(inProfile ? '!px-3 font-extrabold' : undefined, className)}
                href={link}
                isActive={isActive}
            >
                <Trans>Truth Social</Trans>
            </SourceTab>
            {isActive || isHover ? (
                <ClickableButton
                    aria-label={t`Remove Truth Social`}
                    className="absolute -right-1 top-0 size-[18px]"
                    onClick={handleClick}
                >
                    <CloseCircleIcon width={18} height={18} className="text-highlight" />
                </ClickableButton>
            ) : null}
        </span>
    );
});
