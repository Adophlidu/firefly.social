import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { Suspense, useEffect } from 'react';

import { BetError } from '#/components/Bet/BetError.js';
import { PositionClaimModal } from '#/components/Bet/PositionClaimModal.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { betPositionSearchSchema } from '#/helpers/betPositionSearch.js';
import { useLocale } from '#/helpers/getCookies.js';
import { mapPolymarketV2ToLegacy, type PolymarketPosition } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

const PositionAction = {
    CLAIM_PROCEEDS: 'claim-proceeds',
    CLOSE_LOST_POSITION: 'close-lost-position',
} as const;

export const Route = createFileRoute('/bet/position')({
    component: PositionPage,
    pendingComponent: LoadingPanel,
    errorComponent: BetError,
    validateSearch: betPositionSearchSchema,
});

function PositionPage() {
    return (
        <Suspense fallback={<LoadingPanel />}>
            <PositionContent />
        </Suspense>
    );
}

function isValidPositionAction(position: PolymarketPosition, action: string | undefined): boolean {
    return (
        (action === PositionAction.CLAIM_PROCEEDS && position.isWin) ||
        (action === PositionAction.CLOSE_LOST_POSITION && !position.isWin)
    );
}

function PositionContent() {
    const navigate = useNavigate();
    const locale = useLocale();
    const { conditionId, tokenId, action } = useSearch({ from: '/bet/position' });
    const { data: account } = useSuspenseQuery(getPolymarketAccountQueryOptions());
    const proxyAddress = account.proxyAddress;

    const { data: position, isPending } = useQuery({
        queryKey: ['polymarket-position-by-id', proxyAddress.toLowerCase(), conditionId, tokenId],
        enabled: Boolean(conditionId),
        async queryFn() {
            const positions = await getFireflyEndpoint().getPolymarketV2CurrentPositions(proxyAddress, {
                redeemable: true,
                offset: 0,
                limit: 200,
                locale,
            });
            return (
                (positions ?? [])
                    .map((p) => mapPolymarketV2ToLegacy(p, false))
                    .find((p) => p.conditionId === conditionId && (!tokenId || p.tokenId === tokenId)) ?? null
            );
        },
    });

    const isReady = Boolean(position && isValidPositionAction(position, action));

    useEffect(() => {
        // Unknown position or an action that does not match it: back to the bet home.
        if (!conditionId || (!isPending && !isReady)) navigate({ to: '/bet' });
    }, [conditionId, isPending, isReady, navigate]);

    if (!position || !isReady) return <LoadingPanel />;

    return <PositionClaimModal position={position} open onClose={() => navigate({ to: '/bet' })} />;
}
