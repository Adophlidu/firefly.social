import { LeaderboardIcon } from '@dimensiondev/icons/LeaderboardIcon';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { NavigationBar, NavigationBarRight } from '#/components/NavigationBar.js';
import { ModalType } from '#/configs/modalRoutes.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketSettingQueryOptions } from '#/queries/firefly/getPolymarketSettingQueryOptions.js';

interface Props {
    hideActions?: boolean;
    hideExportKey?: boolean;
    title?: ReactNode;
    onBack?: () => void;
    className?: string;
}

export function BetNavigationBar({ hideActions, hideExportKey, title, onBack, className }: Props) {
    const navigate = useNavigate();
    const location = useLocation();
    const { data: account } = useQuery(getPolymarketAccountQueryOptions());
    const { data: setting } = useQuery({
        ...getPolymarketSettingQueryOptions(),
        enabled: !!account,
    });

    const showExportKey = !hideExportKey && !!account && setting?.export_privatekey !== false;

    const openExportKeyModal = () => {
        navigate({
            to: location.pathname,
            search: { modal: ModalType.ExportBetKey },
            replace: true,
        });
    };

    return (
        <NavigationBar
            className={classNames(
                // Opaque in dark mode (FW-8239): the legacy dark:bg-lightBg is a
                // translucent glass color, so scrolling content bled through the
                // sticky bar. Mirrors the tokens-page header treatment (z-20).
                'sticky top-0 z-20 shrink-0 bg-ui-v2-surface-background dark:bg-ui-v2-surface-base',
                className,
            )}
            onBack={onBack ?? (() => navigate({ to: '/', replace: true }))}
        >
            {title ?? <Trans>Predictions</Trans>}
            {!hideActions ? (
                <NavigationBarRight className="gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                                path: '/prediction/leaderboard',
                            });
                        }}
                    >
                        <LeaderboardIcon width={24} height={24} />
                    </button>
                    {showExportKey ? (
                        <button type="button" onClick={openExportKeyModal}>
                            <SettingsIcon width={24} height={24} />
                        </button>
                    ) : null}
                </NavigationBarRight>
            ) : null}
        </NavigationBar>
    );
}
