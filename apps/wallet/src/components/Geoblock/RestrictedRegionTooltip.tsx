import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactElement } from 'react';

/**
 * Mirrors what the Radix TooltipContent used to render for the geoblock tooltips:
 * `z-50 rounded-md bg-main px-3 py-1.5 text-xs text-primaryBottom`.
 *
 * The colour, radius and font-size rules need `!important` because Tooltip.css styles
 * `.tippy-box` with the same specificity, and the padding is scoped to `.tippy-content`
 * -- Tippy's own padded wrapper -- rather than to the box.
 */
const TOOLTIP_CLASS =
    '!rounded-md !bg-main !text-xs !text-primaryBottom overflow-hidden [&_.tippy-content]:px-3 [&_.tippy-content]:py-1.5';

interface RestrictedRegionTooltipProps {
    children: ReactElement;
}

/**
 * The shared geoblock tooltip. `alwaysVisible` drops the packages/ui skin (its
 * `hidden … sm:block` gate never matches inside the wallet iframe) and `enableOnMobile`
 * keeps it mounted on touch devices, so the box is styled entirely by TOOLTIP_CLASS.
 * `placement` / `offset` / `delay` / `zIndex` reproduce Radix's defaults.
 */
export const RestrictedRegionTooltip = memo<RestrictedRegionTooltipProps>(function RestrictedRegionTooltip({
    children,
}) {
    return (
        <Tooltip
            alwaysVisible
            enableOnMobile
            placement="top"
            offset={[0, 4]}
            delay={[700, 0]}
            zIndex={50}
            className={TOOLTIP_CLASS}
            content={<Trans>This feature is currently unavailable in your region.</Trans>}
        >
            {children}
        </Tooltip>
    );
});
