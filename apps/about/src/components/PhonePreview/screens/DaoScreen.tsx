import { Box, Flex } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';
import { DAO_META, PROPOSALS, type ProposalStatus } from '#/fixtures/phonePreview/dao.js';

import { AuthorRow } from '#/components/PhonePreview/ui/AuthorRow.js';
import { Rise } from '#/components/PhonePreview/ui/Rise.js';

const STATUS_STYLE: Record<ProposalStatus, { bg: string; color: string }> = {
    Active: { bg: 'rgba(124,107,255,0.18)', color: C.purple },
    Passed: { bg: 'rgba(54,226,155,0.16)', color: C.green },
    Failed: { bg: 'rgba(239,68,68,0.16)', color: C.red },
};

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <Flex direction="column">
            <span style={{ fontSize: 15, fontWeight: 800, color: C.textMain }}>{value}</span>
            <span style={{ fontSize: 11, color: C.textFaint }}>{label}</span>
        </Flex>
    );
}

/** DAO feed — governance proposals. Static (no demo). */
export function DaoScreen() {
    return (
        <Box style={{ padding: '12px 12px 24px' }}>
            {/* DAO header */}
            <Box
                style={{
                    background: 'linear-gradient(135deg, #7c6bff, #e84bd6)',
                    borderRadius: 18,
                    padding: '16px 18px',
                }}
            >
                <span style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>{DAO_META.name}</span>
                <Flex gap="24px" mt="12px">
                    <Stat label="Treasury" value={DAO_META.treasuryUsd} />
                    <Stat label="Members" value={DAO_META.members} />
                    <Stat label="Token" value={`$${DAO_META.token}`} />
                </Flex>
            </Box>

            <span
                style={{ fontSize: 13, fontWeight: 700, color: C.textMuted, padding: '14px 4px 6px', display: 'block' }}
            >
                Proposals
            </span>

            <Flex direction="column" gap="12px">
                {PROPOSALS.map((p, i) => {
                    const status = STATUS_STYLE[p.status];
                    return (
                        <Rise key={p.id} index={i}>
                            <Box
                                style={{
                                    background: C.surface,
                                    border: `1px solid ${C.hairline}`,
                                    borderRadius: 16,
                                    padding: 14,
                                }}
                            >
                                <Flex align="center" gap="8px" mb="8px">
                                    <span style={{ fontSize: 11.5, fontWeight: 700, color: C.textFaint }}>{p.id}</span>
                                    <span
                                        style={{
                                            marginLeft: 'auto',
                                            fontSize: 11.5,
                                            fontWeight: 700,
                                            padding: '2px 9px',
                                            borderRadius: 999,
                                            background: status.bg,
                                            color: status.color,
                                        }}
                                    >
                                        {p.status}
                                    </span>
                                </Flex>

                                <h3
                                    style={{
                                        fontSize: 15,
                                        fontWeight: 800,
                                        color: C.textMain,
                                        lineHeight: 1.3,
                                        margin: 0,
                                    }}
                                >
                                    {p.title}
                                </h3>
                                <p style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.45, margin: '6px 0 12px' }}>
                                    {p.summary}
                                </p>

                                {/* vote bar */}
                                <Flex
                                    justify="space-between"
                                    style={{ fontSize: 12, fontWeight: 700, marginBottom: 5 }}
                                >
                                    <span style={{ color: C.green }}>For {p.forPct}%</span>
                                    <span style={{ color: C.red }}>Against {100 - p.forPct}%</span>
                                </Flex>
                                <Flex style={{ height: 6, borderRadius: 999, overflow: 'hidden', gap: 2 }}>
                                    <Box style={{ width: `${p.forPct}%`, background: C.green }} />
                                    <Box style={{ flex: 1, background: C.red }} />
                                </Flex>

                                <Flex align="center" justify="space-between" mt="10px">
                                    <span style={{ fontSize: 11.5, color: C.textFaint }}>
                                        {p.votes.toLocaleString()} votes · {p.timing}
                                    </span>
                                </Flex>

                                {p.status === 'Active' && (
                                    <Flex gap="8px" mt="12px">
                                        <Box
                                            style={{
                                                flex: 1,
                                                textAlign: 'center',
                                                padding: '9px 0',
                                                borderRadius: 10,
                                                background: 'rgba(54,226,155,0.16)',
                                                color: C.green,
                                                fontSize: 13,
                                                fontWeight: 700,
                                            }}
                                        >
                                            For
                                        </Box>
                                        <Box
                                            style={{
                                                flex: 1,
                                                textAlign: 'center',
                                                padding: '9px 0',
                                                borderRadius: 10,
                                                background: 'rgba(239,68,68,0.16)',
                                                color: C.red,
                                                fontSize: 13,
                                                fontWeight: 700,
                                            }}
                                        >
                                            Against
                                        </Box>
                                    </Flex>
                                )}

                                <Flex mt="12px">
                                    <AuthorRow author={p.proposer} timestamp={p.timing} showPlatform />
                                </Flex>
                            </Box>
                        </Rise>
                    );
                })}
            </Flex>
        </Box>
    );
}
