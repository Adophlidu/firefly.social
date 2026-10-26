'use client';

import { formatPerpsPrice, formatPerpsSize } from '@dimensiondev/perps-core/utils';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import {
    getOpenOrderTpslChildren,
    type OpenOrderPresentationInput,
    type OpenOrderTpslChild,
} from '#/components/Perps/openOrderPresentation.js';

interface TpslParentOrder extends OpenOrderPresentationInput {
    triggerCondition?: string;
}

interface Props {
    coin: string;
    open: boolean;
    order: TpslParentOrder | null;
    szDecimals?: number;
    onClose: () => void;
}

interface OrderCardProps {
    amount: string;
    coin: string;
    orderType: OpenOrderPresentationInput['orderType'];
    price?: string;
    side: 'A' | 'B';
    trigger?: string;
}

function OrderTypeLabel({ orderType }: Pick<OrderCardProps, 'orderType'>) {
    switch (orderType) {
        case 'Market':
            return <Trans>Market</Trans>;
        case 'Limit':
            return <Trans>Limit</Trans>;
        case 'Stop Market':
            return <Trans>Stop Market</Trans>;
        case 'Stop Limit':
            return <Trans>Stop Limit</Trans>;
        case 'Take Profit Market':
            return <Trans>Take Profit Market</Trans>;
        case 'Take Profit Limit':
            return <Trans>Take Profit Limit</Trans>;
    }
}

function DetailRow({ label, children }: { label: ReactNode; children: ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-4">
            <span className="text-second">{label}</span>
            <span className="min-w-0 text-right font-medium text-main">{children}</span>
        </div>
    );
}

function OrderCard({ amount, coin, orderType, price, side, trigger }: OrderCardProps) {
    const isLong = side === 'B';
    return (
        <div className="flex flex-col gap-2 rounded-lg border-2 border-line p-3 text-small">
            <DetailRow label={<Trans>Order Type</Trans>}>
                <OrderTypeLabel orderType={orderType} />
            </DetailRow>
            <DetailRow label={<Trans>Side</Trans>}>
                <span className={isLong ? 'text-success' : 'text-fail'}>
                    {isLong ? <Trans>Long</Trans> : <Trans>Short</Trans>}
                </span>
            </DetailRow>
            <DetailRow label={<Trans>Amount</Trans>}>
                {amount} {coin}
            </DetailRow>
            <DetailRow label={<Trans>Trigger</Trans>}>{trigger || 'N/A'}</DetailRow>
            <DetailRow label={<Trans>Price</Trans>}>
                {orderType.includes('Market') ? <Trans>Market</Trans> : price || '--'}
            </DetailRow>
        </div>
    );
}

function formatAmount(value: string, szDecimals?: number) {
    return szDecimals === undefined ? value : formatPerpsSize(value, szDecimals);
}

function formatPrice(value: string | undefined, szDecimals?: number) {
    if (!value || szDecimals === undefined) return value;
    return `$${formatPerpsPrice(value, szDecimals)}`;
}

function ChildOrderCard({
    child,
    coin,
    fallbackAmount,
    fallbackSide,
    szDecimals,
}: {
    child: OpenOrderTpslChild;
    coin: string;
    fallbackAmount: string;
    fallbackSide: 'A' | 'B';
    szDecimals?: number;
}) {
    return (
        <OrderCard
            amount={formatAmount(child.origSz ?? child.sz ?? fallbackAmount, szDecimals)}
            coin={coin}
            orderType={child.orderType}
            price={formatPrice(child.limitPx, szDecimals)}
            side={child.side ?? fallbackSide}
            trigger={child.triggerCondition ?? formatPrice(child.triggerPx, szDecimals)}
        />
    );
}

export const PerpsTpslDetailsModal = memo(function PerpsTpslDetailsModal({
    coin,
    open,
    order,
    szDecimals,
    onClose,
}: Props) {
    if (!order) return null;

    const children = getOpenOrderTpslChildren(order).toSorted((first, second) => {
        const firstIsTakeProfit = first.orderType.startsWith('Take Profit');
        const secondIsTakeProfit = second.orderType.startsWith('Take Profit');
        return Number(secondIsTakeProfit) - Number(firstIsTakeProfit);
    });
    const childSide = order.side === 'B' ? 'A' : 'B';
    const hasPair = children.length > 1;

    return (
        <Modal
            open={open}
            onClose={onClose}
            disableDialogClose={false}
            title={<Trans>Take Profit / Stop Loss</Trans>}
            enableClose
            className="max-h-[calc(100vh-32px)] w-[min(720px,calc(100vw-32px))] overflow-y-auto border border-line text-left text-main shadow-2xl"
            panelClassName="px-5 pb-5 md:px-6 md:pb-6"
        >
            <p className="text-center text-sm text-second">
                {hasPair ? (
                    <Trans>If order A is filled, orders B and C will be placed</Trans>
                ) : (
                    <Trans>If order A is filled, the attached order will be placed</Trans>
                )}
            </p>

            <div className="mx-auto mt-5 max-w-[360px]">
                <div className="mb-2 text-center text-sm text-second">
                    <Trans>Order A</Trans>
                </div>
                <OrderCard
                    amount={formatAmount(order.origSz, szDecimals)}
                    coin={coin}
                    orderType={order.orderType}
                    price={formatPrice(order.limitPx, szDecimals)}
                    side={order.side}
                    trigger={order.triggerCondition}
                />
            </div>

            <div aria-hidden className="mx-auto h-8 w-px bg-line" />

            <div
                className={cn('mx-auto grid gap-4', {
                    'max-w-[360px] grid-cols-1': children.length === 1,
                    'grid-cols-1 md:grid-cols-2': children.length > 1,
                })}
            >
                {children.map((child, index) => (
                    <div key={child.oid ?? `${child.orderType}-${child.triggerPx}`}>
                        {hasPair ? (
                            <p className="mb-3 text-center text-small text-second">
                                {index === 0 ? (
                                    <Trans>If order B is filled, cancel order C</Trans>
                                ) : (
                                    <Trans>If order C is filled, cancel order B</Trans>
                                )}
                            </p>
                        ) : null}
                        <div className="mb-2 text-center text-sm text-second">
                            {index === 0 ? <Trans>Order B</Trans> : <Trans>Order C</Trans>}
                        </div>
                        <ChildOrderCard
                            child={child}
                            coin={coin}
                            fallbackAmount={order.origSz}
                            fallbackSide={childSide}
                            szDecimals={szDecimals}
                        />
                    </div>
                ))}
            </div>
        </Modal>
    );
});
