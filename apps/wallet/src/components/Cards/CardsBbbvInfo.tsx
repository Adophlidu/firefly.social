import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import InfoIcon from '#/components/Cards/icons/info.svg';

/**
 * The box is styled entirely here (`alwaysVisible` drops the packages/ui skin, whose `sm:block`
 * gate never matches inside the wallet iframe); `.tippy-content` carries Tippy's own padding.
 * Tippy mounts the box on `body`, outside the page's `ui-v2` scope, so the box opens its own.
 */
const TOOLTIP_CLASS_NAME =
    'ui-v2 !max-w-[260px] !rounded-xl !bg-ui-v2-surface-base !text-ui-v2-text-primary shadow-popup3 [&_.tippy-content]:p-3';

interface Props {
    className?: string;
}

/**
 * The `(i)` next to BBBV (Figma 1236:36118): a focusable button whose tooltip explains the Buyback
 * Base Value. It opens on hover and focus, and on tap on touch screens (`enableOnMobile`; Tippy
 * treats a tap as `mouseenter` there). A click never closes it: Tippy's `hideOnClick` would hide the
 * tooltip the hover before the click just opened, so it is off and only a press outside, mouse leave
 * or blur closes it.
 */
export const CardsBbbvInfo = memo(function CardsBbbvInfo({ className }: Props) {
    return (
        <Tooltip
            alwaysVisible
            enableOnMobile
            placement="bottom"
            trigger="mouseenter focus"
            hideOnClick={false}
            onClickOutside={(instance) => instance.hide()}
            arrow={false}
            zIndex={50}
            className={TOOLTIP_CLASS_NAME}
            content={
                <span className="flex flex-col text-left">
                    <span className="text-xs font-semibold leading-4 text-ui-v2-text-primary">
                        <Trans>Buyback Base Value</Trans>
                    </span>
                    <span className="text-xs font-medium leading-4 text-ui-v2-text-secondary">
                        <Trans>
                            The value this collectible&apos;s buyback offer is calculated from. It is fixed when the set
                            is formed and does not change for the set&apos;s lifetime. It can be higher or lower than
                            the collectible&apos;s current FMV.
                        </Trans>
                    </span>
                </span>
            }
        >
            <button
                type="button"
                aria-label={t`What is BBBV?`}
                className={cn(
                    'pointer-events-auto relative z-10 inline-flex size-3 shrink-0 cursor-help items-center justify-center rounded-full text-ui-v2-text-secondary outline-none focus-visible:ring-2 focus-visible:ring-ui-v2-text-accent',
                    className,
                )}
                onClick={(event) => event.stopPropagation()}
            >
                <InfoIcon width={12} height={12} aria-hidden />
            </button>
        </Tooltip>
    );
});
