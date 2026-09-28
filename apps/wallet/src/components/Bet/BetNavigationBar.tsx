import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import LeaderboardIcon from '#/assets/firefly-wallet/leaderboard.svg';
import SettingIcon from '#/assets/firefly-wallet/settings.svg';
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
            className={classNames('sticky top-0 z-10 bg-pageBg dark:bg-lightBg', className)}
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
                            <SettingIcon width={24} height={24} />
                        </button>
                    ) : null}
                </NavigationBarRight>
            ) : null}
        </NavigationBar>
    );
}
