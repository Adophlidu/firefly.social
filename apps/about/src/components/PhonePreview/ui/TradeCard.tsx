import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';

import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { AuthorRow } from '#/components/PhonePreview/ui/AuthorRow.js';
import { TokenChip } from '#/components/PhonePreview/ui/TokenChip.js';
import type { Trade, TradeToken } from '#/fixtures/phonePreview/flowB.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex, styled } from '#/styled-system/jsx/index.js';

function fmtAmount(n: number) {
    const sign = n > 0 ? '+' : '';
    const abs = Math.abs(n);
    const value = abs >= 1000 ? abs.toLocaleString() : abs.toString();
    return `${sign}${n < 0 ? '-' : ''}${value}`;
}

/** One token row inside the swap pair block. */
function TokenLine({ token, side }: { token: TradeToken; side: 'sold' | 'bought' }) {
    return (
        <Flex align="center" gap="10px" style={{ padding: '10px 12px' }}>
            <TokenChip symbol={token.symbol} color={token.color} iconUrl={token.iconUrl} />
            <Flex direction="column" flex="1" minW="0">
                <span style={{ fontSize: 13.5, fontWeight: 700, color: C.textMain }}>{token.symbol}</span>
                <span style={{ fontSize: 11.5, color: C.textFaint }}>{token.name}</span>
            </Flex>
            <Flex direction="column" align="flex-end">
                <span
                    style={{
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: side === 'sold' ? C.red : C.green,
                    }}
                >
                    {fmtAmount(token.amount)}
                </span>
                <span style={{ fontSize: 11.5, color: C.textFaint }}>${token.usd.toLocaleString()}</span>
            </Flex>
        </Flex>
    );
}

function ActionButton({
    children,
    onClick,
    accent = false,
    dataDemo,
}: {
    children: React.ReactNode;
    onClick?: () => void;
    accent?: boolean;
    dataDemo?: string;
}) {
    return (
        <styled.button
            type="button"
            onClick={onClick}
            data-demo={dataDemo}
            cursor="pointer"
            style={{
                border: 'none',
                background: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 12.5,
                fontWeight: 700,
                color: accent ? C.yellow : C.textMuted,
            }}
        >
            {children}
        </styled.button>
    );
}

/** Trade card with quick-buy (Flow B1 → B2). */
export function TradeCard({ trade, buyDemo }: { trade: Trade; buyDemo?: string }) {
    const { dispatch } = usePhoneApp();

    const openBuy = () =>
        dispatch({
            type: 'OPEN_BUY',
            draft: {
                tradeId: trade.id,
                venue: trade.venue,
                pay: {
                    symbol: 'USDC',
                    color: '#2775ca',
                    balance: 234.56,
                },
                receive: { symbol: trade.bought.symbol, color: trade.bought.color, iconUrl: trade.bought.iconUrl },
                // received per 1 unit paid
                rate: trade.bought.amount / trade.bought.usd,
            },
        });

    return (
        <Box style={{ background: C.surface, border: `1px solid ${C.hairline}`, borderRadius: 16, padding: 14 }}>
            <AuthorRow author={trade.author} timestamp={trade.timestamp} showPlatform />

            <p style={{ fontSize: 14, lineHeight: 1.55, color: '#bdc3c9', margin: '12px 0' }}>
                {trade.caption ?? 'Small add to the position. Keeping some cash on the sidelines.'}
            </p>
            {/* swap badge row */}
            <Flex align="center" gap="8px" mt="12px">
                <Flex
                    align="center"
                    gap="5px"
                    style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: 'rgba(255,255,255,0.06)',
                        fontSize: 12,
                        fontWeight: 600,
                        color: C.textMuted,
                    }}
                >
                    <TransferIcon width={13} height={13} />
                    Swapped
                </Flex>
                <span style={{ fontSize: 12, color: C.textFaint }}>on {trade.venue}</span>
            </Flex>

            {/* token pair */}
            <Box
                mt="12px"
                style={{ borderRadius: 14, background: 'rgba(0,0,0,0.35)', border: `1px solid ${C.hairline}` }}
            >
                <TokenLine token={trade.sold} side="sold" />
                <Box style={{ height: 1, background: C.hairline }} />
                <TokenLine token={trade.bought} side="bought" />
            </Box>

            {/* actions */}
            <Flex align="center" gap="20px" mt="12px">
                <ActionButton accent onClick={openBuy} dataDemo={buyDemo}>
                    <LightningIcon variant="filled" width={15} height={15} />
                    Copy trade
                </ActionButton>
                <Flex gap="18px" ml="auto" style={{ color: C.textFaint }}>
                    <HeartIcon width={17} height={17} />
                    <ShareIcon width={17} height={17} />
                    <MoreIcon width={17} height={17} />
                </Flex>
            </Flex>
        </Box>
    );
}
