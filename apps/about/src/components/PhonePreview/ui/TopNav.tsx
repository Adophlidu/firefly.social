import { GiftIcon } from '@dimensiondev/icons/GiftIcon';

import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { Avatar } from '#/components/PhonePreview/ui/Avatar.js';
import { useTabIndicator } from '#/components/PhonePreview/ui/useTabIndicator.js';
import { C, CURRENT_USER, TOP_TABS } from '#/fixtures/phonePreview/shared.js';
import { Flex, styled } from '#/styled-system/jsx/index.js';

const UNDERLINE_W = 18;

/** Profile avatar · Discover / Following tabs · gift icon. */
export function TopNav() {
    const { state, dispatch } = usePhoneApp();
    const { listRef, setTabRef, indicator, indicatorTransition } = useTabIndicator(state.topTab);

    return (
        <Flex
            align="center"
            justify="space-between"
            flexShrink="0"
            style={{ height: 48, padding: '0 16px', color: C.textMain }}
        >
            <Avatar author={CURRENT_USER} size={28} />

            <Flex ref={listRef} align="center" gap="20px" position="relative">
                <styled.span
                    position="absolute"
                    bottom="-2px"
                    pointerEvents="none"
                    style={{
                        left: indicator.left + indicator.width / 2 - UNDERLINE_W / 2,
                        width: UNDERLINE_W,
                        height: 3,
                        borderRadius: 2,
                        background: C.purple,
                        opacity: indicator.opacity,
                        transition: indicatorTransition,
                    }}
                />
                {TOP_TABS.map((tab) => {
                    const active = state.topTab === tab;
                    return (
                        <styled.button
                            key={tab === 'Discover' ? 'For you' : tab}
                            ref={setTabRef(tab)}
                            type="button"
                            onClick={() => dispatch({ type: 'SET_TOP_TAB', tab })}
                            cursor="pointer"
                            zIndex={1}
                            style={{
                                background: 'none',
                                border: 'none',
                                padding: '4px 0',
                                fontSize: 16,
                                lineHeight: 1.2,
                                fontWeight: 600,
                                color: active ? C.textMain : C.textFaint,
                                transition: 'color 0.22s ease',
                            }}
                        >
                            {tab === 'Discover' ? 'For you' : tab}
                        </styled.button>
                    );
                })}
            </Flex>

            <span style={{ color: C.textMuted }}>
                <GiftIcon width={22} height={22} />
            </span>
        </Flex>
    );
}
