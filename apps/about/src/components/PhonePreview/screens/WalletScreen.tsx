import { Box, Flex } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';
import { WALLET_FIXTURE } from '#/fixtures/phonePreview/appScreens.js';

import { TokenChip } from '#/components/PhonePreview/ui/TokenChip.js';

/** Wallet tab: static balance summary (docs/FLOWS.md app shell). */
export function WalletScreen() {
    return (
        <Box style={{ padding: '12px 12px 24px' }}>
            <Box
                animation="ff-rise 0.4s cubic-bezier(0.16,1,0.3,1) both"
                style={{
                    background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`,
                    borderRadius: 18,
                    padding: '18px 18px 20px',
                }}
            >
                <span style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.8)' }}>Total balance</span>
                <div style={{ fontSize: 30, fontWeight: 800, color: '#fff', marginTop: 4 }}>
                    ${WALLET_FIXTURE.totalUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
            </Box>

            <span
                style={{ fontSize: 13, fontWeight: 700, color: C.textMuted, padding: '16px 4px 6px', display: 'block' }}
            >
                Tokens
            </span>
            <Flex direction="column" gap="10px">
                {WALLET_FIXTURE.tokens.map((token, i) => (
                    <Flex
                        key={token.symbol}
                        align="center"
                        gap="12px"
                        animation="ff-rise 0.4s cubic-bezier(0.16,1,0.3,1) both"
                        style={{
                            background: C.surface,
                            border: `1px solid ${C.hairline}`,
                            borderRadius: 14,
                            padding: 12,
                            animationDelay: `${i * 70}ms`,
                        }}
                    >
                        <TokenChip symbol={token.symbol} color={token.color} size={36} />
                        <Flex direction="column" flex="1" minW="0">
                            <span style={{ fontSize: 13.5, fontWeight: 700, color: C.textMain }}>{token.symbol}</span>
                            <span style={{ fontSize: 12, color: C.textFaint }}>{token.name}</span>
                        </Flex>
                        <Flex direction="column" align="flex-end">
                            <span style={{ fontSize: 13.5, fontWeight: 700, color: C.textMain }}>{token.balance}</span>
                            <span style={{ fontSize: 12, color: C.textFaint }}>${token.usd.toLocaleString()}</span>
                        </Flex>
                    </Flex>
                ))}
            </Flex>
        </Box>
    );
}
