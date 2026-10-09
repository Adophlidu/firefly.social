import { Box, styled } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';

import { keypadDemo } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';

const KEYS: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

function Key({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <styled.button
            type="button"
            onClick={onClick}
            data-demo={keypadDemo(label)}
            aria-label={label === 'back' ? 'Delete digit' : label}
            cursor="pointer"
            style={{
                border: 'none',
                background: 'transparent',
                color: C.textMain,
                fontSize: 26,
                fontWeight: 400,
                padding: '10px 0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            {label === 'back' ? (
                <svg
                    width={26}
                    height={26}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                >
                    <path d="M18.07 8 14.68 11.39M13.45 12.62 10.07 16M10.07 8 13.45 11.39M14.68 12.62 18.07 16M8.25 5 21.25 5 21.25 19 8.25 19 2.75 12Z" />
                </svg>
            ) : (
                label
            )}
        </styled.button>
    );
}

/**
 * iOS-style numeric keypad built into the swap/order sheets (no separate
 * keyboard overlay). Each key edits `state.amountEdit` via the KEYPAD action.
 */
export function Keypad() {
    const { dispatch } = usePhoneApp();
    return (
        <Box style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', columnGap: 8, rowGap: 2 }}>
            {KEYS.map((k) => (
                <Key key={k} label={k} onClick={() => dispatch({ type: 'KEYPAD', key: k })} />
            ))}
        </Box>
    );
}
