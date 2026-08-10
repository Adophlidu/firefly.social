'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { formatAddressEthereum } from '@dimensiondev/web3/utils';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { formatPolymarketNumber } from '#/components/Polymarket/formatPolymarketNumber.js';
import { PredictionPlatformIcon } from '#/components/Prediction/PredictionPlatformIcon.js';
import { PredictionPlatformName } from '#/components/Prediction/PredictionPlatformName.js';
import { Link } from '#/esm/Link.js';
import { formatPrice } from '#/helpers/formatPrice.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useProxyWalletInfo } from '#/hooks/prediction/useProxyWalletInfo.js';
import {
    captureOpinionProfileDetailClick,
    capturePolymarketProfileDetailClick,
} from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetPortfolioItem } from '#/providers/types/Firefly.js';

interface PredictionProfileCardUIProps {
    profile: BetPortfolioItem;
}

export const PredictionProfileCardUI = memo<PredictionProfileCardUIProps>(function BetsProfileCard({ profile }) {
    const { data: socialProfile } = useProxyWalletInfo(profile.platform, profile.proxy);

    const isFireflyUser = useMemo(() => !!socialProfile?.account, [socialProfile]);
    const targetFireflyAccountId = useMemo(
        () => socialProfile?.account?.accountID || socialProfile?.fireflyAccountId,
        [socialProfile],
    );

    const handleProfileClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (profile.platform === PredictionPlatform.Polymarket) {
            capturePolymarketProfileDetailClick({
                target_polymarket_name: profile.platform_name,
                target_proxy_wallet_address: profile.proxy,
                target_wallet_address: profile.wallet,
                is_firefly_user: isFireflyUser,
                target_firefly_account_id: targetFireflyAccountId,
            });
        } else if (profile.platform === PredictionPlatform.Opinion) {
            captureOpinionProfileDetailClick({
                target_opinion_name: profile.platform_name,
                target_proxy_wallet_address: profile.proxy,
                target_wallet_address: profile.wallet,
                is_firefly_user: isFireflyUser,
                target_firefly_account_id: targetFireflyAccountId,
            });
        }
    };

    return (
        <Link
            className="flex flex-col gap-3 rounded-xl bg-primaryBottom p-3 md:flex-row"
            href={RouteResolver.betsProfile(profile.proxy, {
                platform: profile.platform,
            })}
            onClick={handleProfileClick}
            data-disable-progress
        >
            <div className="flex min-w-0 flex-1 shrink-0 items-center gap-2 text-main">
                <PredictionPlatformIcon platform={profile.platform} className="shrink-0 rounded-full" size={32} />
                <div className="flex h-9 min-w-0 flex-1 flex-col items-start">
                    <div className="w-full shrink-0 truncate text-sm font-semibold">
                        {profile.platform_name || <PredictionPlatformName platform={profile.platform} />}
                    </div>
                    <div className="flex items-center text-[13px] font-medium text-second">
                        {formatAddressEthereum(profile.proxy, 4, 2)}
                        <CopyTextButton
                            className="ml-2 text-second"
                            size={14}
                            text={profile.proxy}
                            copyTooltip={<Trans>Copy</Trans>}
                            copiedTooltip={<Trans>Copied</Trans>}
                            data-prevent-progress
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                            }}
                        />
                    </div>
                </div>
            </div>
            <div className="flex min-w-0 flex-1 shrink-0 justify-between gap-3 pl-10 md:pl-0">
                <div className="flex h-9 flex-1 shrink-0 flex-col items-start justify-between gap-1">
                    <div className="text-xs text-second">
                        <Trans>Portfolio</Trans>
                    </div>
                    <div className="relative text-sm font-semibold text-main">
                        {`$${profile ? formatPrice(profile.balance.toFixed(2)) : '-'}`}
                    </div>
                </div>
                <div className="flex h-9 flex-1 shrink-0 flex-col items-end justify-between gap-1">
                    <div className="text-xs text-second">
                        <Trans>PnL</Trans>
                    </div>
                    <div className="relative text-success">
                        <span
                            className={`text-sm font-semibold ${
                                !profile ? '' : profile.pnl < 0 ? 'text-danger' : 'text-success'
                            }`}
                        >
                            {formatPolymarketNumber(profile?.pnl, { sign: true })}
                            {/* <span className="ml-0.5 text-xs font-normal">{toRate(profile?.pnl_rate)}</span> */}
                        </span>
                    </div>
                </div>
            </div>
        </Link>
    );
});
