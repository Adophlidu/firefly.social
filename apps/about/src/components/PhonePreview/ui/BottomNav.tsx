import { Flex, styled } from '#/styled-system/jsx/index.js';

import { BOTTOM_NAV } from '#/fixtures/phonePreview/shared.js';

import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { TabBarIcon } from '#/components/PhonePreview/ui/TabBarIcon.js';

/** Bottom navigation pill bar: Home · Search · Wallet · Predictions · Notifications. */
export function BottomNav() {
    const { state, dispatch } = usePhoneApp();
    return (
        <Flex
            align="center"
            justify="space-around"
            flexShrink="0"
            style={{
                height: 64,
                padding: '0 8px 14px',
                background: 'rgba(0,0,0,0.6)',
                backdropFilter: 'blur(12px)',
                borderTop: '1px solid rgba(255,255,255,0.10)',
            }}
        >
            {BOTTOM_NAV.map(({ id, label }) => {
                const active = state.bottomTab === id;
                return (
                    <styled.button
                        key={id}
                        type="button"
                        aria-label={label}
                        onClick={() => dispatch({ type: 'SET_BOTTOM_TAB', tab: id })}
                        cursor="pointer"
                        style={{
                            background: 'none',
                            border: 'none',
                            padding: 6,
                            display: 'flex',
                            transform: active ? 'scale(1.12)' : 'scale(1)',
                            transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                        css={{
                            '&:active': {
                                transform: active ? 'scale(1.04)' : 'scale(0.9)',
                            },
                        }}
                    >
                        <TabBarIcon tab={id} active={active} />
                    </styled.button>
                );
            })}
        </Flex>
    );
}
