import FireflyLogo from '@dimensiondev/assets/firefly-small.svg';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';
import QRCode from 'react-qr-code';

/** Branch link that sends a phone to the App Store or Google Play. */
const DOWNLOAD_APP_URL = 'https://5euxu.app.link/PHvNiyVemIb';

export interface DownloadAppQRCodeProps {
    /** Link encoded in the code; defaults to the download-app link. */
    value?: string;
    size?: number;
    className?: string;
}

/**
 * The download-app QR code with the Firefly logo in the middle.
 * Light mode is black modules on white. Dark mode flips to white modules on black;
 * `currentColor` follows the wrapper so both stay scannable.
 */
export const DownloadAppQRCode = memo(function DownloadAppQRCode({
    value = DOWNLOAD_APP_URL,
    size = 170,
    className,
}: DownloadAppQRCodeProps) {
    // tile and logo keep the 45 / 28x36 proportions of the original 170px code
    const tile = Math.round((size * 45) / 170);
    return (
        <div className={cn('relative rounded-lg bg-white p-3 text-black dark:bg-black dark:text-white', className)}>
            {/* the logo covers ~7% of the code; M-level correction tolerates 15% */}
            <QRCode value={value} size={size} level="M" bgColor="transparent" fgColor="currentColor" />
            <div
                className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-white dark:bg-black"
                style={{ width: tile, height: tile }}
            >
                <FireflyLogo width={Math.round((tile * 28) / 45)} height={Math.round((tile * 36) / 45)} />
            </div>
        </div>
    );
});
