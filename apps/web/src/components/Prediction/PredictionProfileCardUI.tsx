'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { PredictionPortfolioCard } from '@dimensiondev/ui/PredictionPortfolioCard';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { memo, useMemo } from 'react';

import { formatPolymarketNumber } from '#/components/Polymarket/formatPolymarketNumber.js';
import { Link } from '#/esm/Link.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useProxyWalletInfo } from '#/hooks/prediction/useProxyWalletInfo.js';
import {
    captureOpinionProfileDetailClick,
    capturePolymarketProfileDetailClick,
} from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetPortfolioItem } from '#/providers/types/Firefly.js';

interface PredictionProfileCardUIProps {
    profile: BetPortfolioItem;
    className?: string;
}

export const PredictionProfileCardUI = memo<PredictionProfileCardUIProps>(function BetsProfileCard({
    profile,
    className,
}) {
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
        <PredictionPortfolioCard
            className={className}
            platform={profile.platform}
            platformName={profile.platform_name}
            proxyAddress={profile.proxy}
            proxyLabel={formatAddressEthereum(profile.proxy, 4, 2)}
            portfolio={`$${formatPrice(profile.balance.toFixed(2))}`}
            pnl={formatPolymarketNumber(profile.pnl, { sign: true })}
            pnlNegative={profile.pnl < 0}
            href={RouteResolver.betsProfile(profile.proxy, { platform: profile.platform })}
            onClick={handleProfileClick}
            LinkComponent={Link}
        />
    );
});
