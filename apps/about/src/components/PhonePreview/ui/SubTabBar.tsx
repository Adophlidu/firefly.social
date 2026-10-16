import { FilterIcon } from '@dimensiondev/icons/FilterIcon';

import { subtabDemo } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { useTabIndicator } from '#/components/PhonePreview/ui/useTabIndicator.js';
import { C, SUB_TABS } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex, styled } from '#/styled-system/jsx/index.js';

/** Horizontally scrollable feed sub-tabs + filter icon. */
export function SubTabBar() {
    const { state, dispatch } = usePhoneApp();
    const { listRef, setTabRef, indicator, indicatorTransition } = useTabIndicator(state.subTab);

    return (
        <Flex align="center" flexShrink="0" style={{ height: 44, paddingRight: 8 }}>
            <Box flex="1" minW="0" style={{ overflow: 'visible' }}>
                <Flex
                    ref={listRef}
                    align="center"
                    gap="4px"
                    position="relative"
                    style={{ height: 44, padding: '0 12px', overflowX: 'auto', scrollbarWidth: 'none' }}
                    css={{ '&::-webkit-scrollbar': { display: 'none' } }}
                >
                    <Box
                        position="absolute"
                        top="6px"
                        pointerEvents="none"
                        zIndex={0}
                        style={{
                            left: indicator.left,
                            width: indicator.width,
                            height: 32,
                            borderRadius: 999,
                            background: C.surfaceRaised,
                            opacity: indicator.opacity,
                            transition: indicatorTransition,
                        }}
                    />
                    {SUB_TABS.map((tab) => {
                        const active = state.subTab === tab;
                        return (
                            <styled.button
                                key={tab}
                                ref={setTabRef(tab)}
                                type="button"
                                onClick={() => dispatch({ type: 'SET_SUB_TAB', tab })}
                                data-demo={subtabDemo(tab)}
                                cursor="pointer"
                                flexShrink="0"
                                zIndex={1}
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    padding: '6px 13px',
                                    borderRadius: 999,
                                    fontSize: 14,
                                    lineHeight: 1.2,
                                    whiteSpace: 'nowrap',
                                    fontWeight: 600,
                                    color: active ? C.textMain : C.textMuted,
                                    transition: 'color 0.22s ease',
                                }}
                            >
                                {tab === 'Swap' ? 'Trades' : tab}
                            </styled.button>
                        );
                    })}
                </Flex>
            </Box>
            <span style={{ color: C.textMuted, paddingLeft: 6, flexShrink: 0 }}>
                <FilterIcon width={20} height={20} />
            </span>
        </Flex>
    );
}
