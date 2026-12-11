'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { Loading } from '@dimensiondev/ui/Loading';
import { Modal } from '@dimensiondev/ui/Modal';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, type ReactNode, type Ref, useEffect, useState } from 'react';

import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { fetchPerpsWeeklyRecap } from '#/components/Perps/perpsTradeShare.js';
import { fetchPerpsRecapShareImage, openPerpsRecapCompose } from '#/components/Perps/perpsWeeklyRecapShare.js';
import { STALE_TIMES } from '#/constants/query.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import type { PerpsWeeklyRecap } from '#/helpers/perps/buildPerpsWeeklyRecap.js';
import { formatPerpsShareRoe, PERPS_SHARE_IMAGE_ASPECT_RATIO } from '#/helpers/perpsShareImage.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type {
    PerpsWeeklyRecapModalOpenProps,
    PerpsWeeklyRecapModalRefType,
} from '#/modals/PerpsWeeklyRecapModal/refs.js';

function RecapStat({ label, value, tone }: { label: ReactNode; value: string; tone?: 'up' | 'down' }) {
    return (
        <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-second">{label}</span>
            <span
                className={cn(
                    'truncate text-medium font-bold tabular-nums',
                    tone === 'up' ? 'text-success' : tone === 'down' ? 'text-fail' : 'text-main',
                )}
            >
                {value}
            </span>
        </div>
    );
}

/** The recap's figures: percentages and counts only. A figure the recap could not compute is not shown. */
function RecapStats({ recap }: { recap: PerpsWeeklyRecap }) {
    const toTone = (value: number) => (value >= 0 ? 'up' : 'down');
    return (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            {recap.weekReturn !== undefined ? (
                <RecapStat
                    label={<Trans>7D Return</Trans>}
                    value={formatPerpsShareRoe(recap.weekReturn)}
                    tone={toTone(recap.weekReturn)}
                />
            ) : null}
            <RecapStat label={<Trans>Closed Trades</Trans>} value={recap.closedTrades.toLocaleString()} />
            <RecapStat label={<Trans>Win Rate</Trans>} value={`${recap.winRate}%`} />
            <RecapStat label={<Trans>Long / Short</Trans>} value={`${recap.longShare}% / ${100 - recap.longShare}%`} />
            {recap.mostTradedCoin ? (
                <RecapStat label={<Trans>Most Traded</Trans>} value={toPerpsCoinDisplayName(recap.mostTradedCoin)} />
            ) : null}
            {recap.bestTrade ? (
                <RecapStat
                    label={<Trans>Best Trade</Trans>}
                    value={`${toPerpsCoinDisplayName(recap.bestTrade.coin)} ${formatPerpsShareRoe(recap.bestTrade.percent)}`}
                    tone={toTone(recap.bestTrade.percent)}
                />
            ) : null}
        </div>
    );
}

const PerpsWeeklyRecapContent = memo(function PerpsWeeklyRecapContent({
    address,
    recap: preview,
    onClose,
}: PerpsWeeklyRecapModalOpenProps & { onClose: () => void }) {
    const recapQuery = useQuery({
        queryKey: ['perps', 'weekly-recap', address.toLowerCase()],
        queryFn: ({ signal }) => fetchPerpsWeeklyRecap(address, signal),
        enabled: !preview,
        staleTime: STALE_TIMES.MINUTE_1,
    });
    const recap = preview ?? recapQuery.data ?? null;

    const imageQuery = useQuery({
        queryKey: ['perps', 'weekly-recap-image', address.toLowerCase(), recap],
        queryFn: () => (recap ? fetchPerpsRecapShareImage(recap, address) : null),
        enabled: !!recap,
        staleTime: Number.POSITIVE_INFINITY,
        retry: 1,
    });
    const blob = imageQuery.data ?? null;

    // The preview shows a blob: object URL, revoked when the card changes or the modal closes.
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    useEffect(() => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setImageUrl(url);
        return () => {
            URL.revokeObjectURL(url);
            setImageUrl(null);
        };
    }, [blob]);

    const [sharing, setSharing] = useState(false);
    const share = async () => {
        if (!recap || !blob) return;
        setSharing(true);

        try {
            onClose();
            await openPerpsRecapCompose(recap, blob);
        } catch {
            enqueueErrorMessage(t`Failed to open the composer. Please try again.`);
        } finally {
            setSharing(false);
        }
    };

    if (!preview && recapQuery.isLoading) return <Loading minHeight={320} />;

    if (!preview && recapQuery.error) {
        return (
            <LoadErrorFallback
                size="md"
                message={<Trans>Failed to load your weekly recap</Trans>}
                onRetry={() => void recapQuery.refetch()}
                retrying={recapQuery.isFetching}
            />
        );
    }

    if (!recap) {
        return (
            <NoResultsFallback
                size="md"
                message={<Trans>No closed trades in the last 7 days</Trans>}
                description={<Trans>Close a trade and your week in Perps shows up here.</Trans>}
            />
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <RecapStats recap={recap} />
            <div className="mx-auto w-full max-w-[280px]" style={{ aspectRatio: PERPS_SHARE_IMAGE_ASPECT_RATIO }}>
                {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl} alt={t`Weekly recap card`} className="size-full rounded-xl object-cover" />
                ) : imageQuery.error ? (
                    <LoadErrorFallback
                        size="sm"
                        fill
                        message={<Trans>Failed to generate the share image</Trans>}
                        onRetry={() => void imageQuery.refetch()}
                        retrying={imageQuery.isFetching}
                    />
                ) : (
                    <Loading minHeight="100%" aria-label={t`Generating the share image`} />
                )}
            </div>
            <ActionButton disabled={!blob} loading={sharing} onClick={() => void share()}>
                <Trans>Share</Trans>
            </ActionButton>
        </div>
    );
});

interface Props {
    ref: Ref<PerpsWeeklyRecapModalRefType>;
}

/** The user's last 7 days of perps trading, with the recap card and a Share action. */
export function PerpsWeeklyRecapModal({ ref }: Props) {
    const [props, setProps] = useState<PerpsWeeklyRecapModalOpenProps>();
    const [open, dispatch] = useSingletonModal(ref, {
        name: 'perps-weekly-recap-modal',
        onOpen: (props) => setProps(props),
    });
    const onClose = () => dispatch?.close();

    return (
        <Modal
            open={open}
            onClose={onClose}
            onExited={() => setProps(undefined)}
            size="sm"
            title={<Trans>Weekly recap</Trans>}
            enableClose
            disableDialogClose={false}
        >
            {props ? <PerpsWeeklyRecapContent {...props} onClose={onClose} /> : null}
        </Modal>
    );
}
