import { memo } from 'react';
import QRCode from 'react-qr-code';

/**
 * Follows the theme through CSS: modules use `currentColor` and the background
 * stays transparent, so the parent tile paints it with `bg-white dark:bg-black`.
 */
export const ThemedQRCode = memo(function ThemedQRCode({ value, size }: { value: string; size: number }) {
    return (
        <QRCode
            value={value}
            size={size}
            bgColor="transparent"
            fgColor="currentColor"
            className="text-black dark:text-white"
        />
    );
});
