import { ClearIcon } from '@dimensiondev/icons/ClearIcon';

import { keypadDemo } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, styled } from '#/styled-system/jsx/index.js';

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
            {label === 'back' ? <ClearIcon width={26} height={26} /> : label}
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
