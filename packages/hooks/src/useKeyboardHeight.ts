import { useEffect, useState } from 'react';

interface VirtualKeyboard {
    boundingRect: DOMRect;
    overlaysContent: boolean;
    addEventListener?: (type: string, listener: (event: { target: { boundingRect: DOMRect } }) => void) => void;
    removeEventListener?: (type: string, listener: (event: { target: { boundingRect: DOMRect } }) => void) => void;
}

function getVirtualKeyboard(): VirtualKeyboard | undefined {
    if (typeof navigator !== 'undefined' && 'virtualKeyboard' in navigator) {
        return (navigator as Navigator & { virtualKeyboard: VirtualKeyboard }).virtualKeyboard;
    }
    return undefined;
}

/**
 * This is an advanced behavior only available in some browsers.
 * be careful when using this hook, it may not work as expected in some browsers.
 */
export function useKeyboardHeight() {
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const [available, setAvailable] = useState(false);

    useEffect(() => {
        try {
            const handler = (event: { target: { boundingRect: DOMRect } }) => {
                setKeyboardHeight(event.target.boundingRect.height || 0);
            };
            const virtualKeyboard = getVirtualKeyboard();
            if (virtualKeyboard) {
                virtualKeyboard.overlaysContent = true;
                virtualKeyboard.addEventListener?.('geometrychange', handler);

                setKeyboardHeight(virtualKeyboard.boundingRect?.height || 0);
                setAvailable(true);
            }

            return () => {
                getVirtualKeyboard()?.removeEventListener?.('geometrychange', handler);
            };
        } catch {
            setKeyboardHeight(0);
            setAvailable(false);

            return () => {};
        }
    }, []);

    return { keyboardHeight, available };
}
