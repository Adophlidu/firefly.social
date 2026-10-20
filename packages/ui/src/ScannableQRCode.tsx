import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { cn } from '@dimensiondev/utils/cn';
import type { ReactNode } from 'react';
import QRCode from 'react-qr-code';

export interface ScannableQRCodeProps {
    size?: number;
    iconSize?: number;
    url: string;
    scanned: boolean;
    countdown: number;
    showReload?: boolean;
    /** brand mark drawn on a white tile in the middle of the code */
    logo?: ReactNode;
}

export function ScannableQRCode({
    url,
    size = 238,
    iconSize = 80,
    scanned,
    countdown,
    showReload = false,
    logo,
}: ScannableQRCodeProps) {
    const blurred = countdown === 0 || scanned || showReload;
    return (
        <div className="relative flex items-center justify-center">
            <div className={cn('rounded-2xl bg-white p-4', blurred ? 'blur-md' : '')}>
                {/* the logo covers ~6% of the code; M-level correction tolerates 15% */}
                <QRCode value={url} size={size} level={logo ? 'M' : 'L'} />
            </div>
            {logo && !blurred ? (
                <span
                    aria-hidden
                    className="absolute flex items-center justify-center rounded-lg bg-white"
                    style={{ width: size / 4, height: size / 4 }}
                >
                    {logo}
                </span>
            ) : null}
            {countdown === 0 || showReload ? (
                <ReloadIcon className="absolute inset-0 m-auto text-white" width={iconSize} height={iconSize} />
            ) : null}
        </div>
    );
}
