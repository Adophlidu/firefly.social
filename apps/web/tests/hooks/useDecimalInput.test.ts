/// @vitest-environment jsdom
import { useDecimalInput } from '@dimensiondev/hooks/useDecimalInput';
import { act, renderHook } from '@testing-library/react';
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
import { describe, expect, test, vi } from 'vitest';

function setup(maxDecimals?: number, value = '') {
    const onValueChange = vi.fn();
    const { result } = renderHook(() => useDecimalInput({ value, onValueChange, maxDecimals }));
    return { inputProps: result.current.inputProps, onValueChange };
}

function change(inputProps: ReturnType<typeof setup>['inputProps'], raw: string) {
    act(() => {
        inputProps.onChange({ target: { value: raw } } as ChangeEvent<HTMLInputElement>);
    });
}

function beforeInput(
    inputProps: ReturnType<typeof setup>['inputProps'],
    data: string,
    current: string,
    selection = current.length,
) {
    const preventDefault = vi.fn();
    inputProps.onBeforeInput({
        nativeEvent: { data } as unknown as Event,
        currentTarget: { value: current, selectionStart: selection, selectionEnd: selection },
        preventDefault,
    } as unknown as FormEvent<HTMLInputElement>);
    return preventDefault;
}

describe('useDecimalInput', () => {
    test('exposes a decimal text input', () => {
        const { inputProps } = setup(2, '1.5');
        expect(inputProps).toMatchObject({ value: '1.5', type: 'text', inputMode: 'decimal' });
    });

    test('strips non-numeric characters and the $ prefix on change', () => {
        const { inputProps, onValueChange } = setup();
        change(inputProps, '$1a2b.3c');
        expect(onValueChange).toHaveBeenLastCalledWith('12.3');
    });

    test('keeps only the first dot and truncates to maxDecimals', () => {
        const { inputProps, onValueChange } = setup(2);
        change(inputProps, '1.2.345');
        expect(onValueChange).toHaveBeenLastCalledWith('1.23');
    });

    test('honours a custom maxDecimals', () => {
        const { inputProps, onValueChange } = setup(4);
        change(inputProps, '0.123456');
        expect(onValueChange).toHaveBeenLastCalledWith('0.1234');
    });

    test('normalizes full-width digits and CJK dot variants', () => {
        const { inputProps, onValueChange } = setup();
        change(inputProps, '１２。５');
        expect(onValueChange).toHaveBeenLastCalledWith('12.5');

        change(inputProps, '３．０');
        expect(onValueChange).toHaveBeenLastCalledWith('3.0');
    });

    test('allows clearing the input', () => {
        const { inputProps, onValueChange } = setup();
        change(inputProps, '');
        expect(onValueChange).toHaveBeenLastCalledWith('');
    });

    test.each(['e', 'E', '+', '-'])('blocks the %s key', (key) => {
        const { inputProps } = setup();
        const preventDefault = vi.fn();
        inputProps.onKeyDown({ key, preventDefault } as unknown as KeyboardEvent<HTMLInputElement>);
        expect(preventDefault).toHaveBeenCalled();
    });

    test('lets digit keys through', () => {
        const { inputProps } = setup();
        const preventDefault = vi.fn();
        inputProps.onKeyDown({ key: '5', preventDefault } as unknown as KeyboardEvent<HTMLInputElement>);
        expect(preventDefault).not.toHaveBeenCalled();
    });

    test('blocks alphabet input from an IME before it lands', () => {
        const { inputProps } = setup();
        expect(beforeInput(inputProps, 'ni', '1')).toHaveBeenCalled();
    });

    test('blocks input that would exceed maxDecimals', () => {
        const { inputProps } = setup(2);
        expect(beforeInput(inputProps, '9', '1.23')).toHaveBeenCalled();
        expect(beforeInput(inputProps, '9', '1.2')).not.toHaveBeenCalled();
    });

    test('checks validity at the caret, not at the end', () => {
        const { inputProps } = setup(2);
        // Inserting before the dot keeps two decimals.
        expect(beforeInput(inputProps, '9', '1.23', 1)).not.toHaveBeenCalled();
    });

    test('leaves symbols for onChange to sanitize', () => {
        const { inputProps } = setup();
        expect(beforeInput(inputProps, '#', '1')).not.toHaveBeenCalled();
    });
});
