import { LeaderboardIcon } from '@dimensiondev/icons/LeaderboardIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { BetSettingsMenu } from '#/components/Bet/BetSettingsMenu.js';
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
    // Absent auto_redeem_enabled = old backend → the gear keeps today's export-only behavior.
    const showSettings = showExportKey || typeof account?.auto_redeem_enabled === 'boolean';

    const openExportKeyModal = () => {
        navigate({
            to: location.pathname,
            search: { modal: ModalType.ExportBetKey },
            replace: true,
        });
    };

    return (
        <NavigationBar
            className={cn(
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
                    <IconButton
                        icon={LeaderboardIcon}
                        label={t`Leaderboard`}
                        size="lg"
                        onClick={() => {
                            iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                                path: '/prediction/leaderboard',
                            });
                        }}
                    />
                    {showSettings ? (
                        <BetSettingsMenu
                            showExportKey={showExportKey}
                            autoRedeemEnabled={account?.auto_redeem_enabled}
                            onExportKey={openExportKeyModal}
                        />
                    ) : null}
                </NavigationBarRight>
            ) : null}
        </NavigationBar>
    );
}
