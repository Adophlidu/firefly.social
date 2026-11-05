'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { DownloadAppQRCode } from '#/signed-out/DownloadAppQRCode.js';

export interface GetAppQRCodeCardProps {
    /** Link encoded in the code; defaults to the download-app link. */
    value?: string;
    className?: string;
}

/** "Scan to get the app" card: a caption over the download-app QR code. The app positions it. */
export const GetAppQRCodeCard = memo(function GetAppQRCodeCard({ value, className }: GetAppQRCodeCardProps) {
    return (
        <div
            className={cn(
                'border-line bg-primaryBottom flex w-fit flex-col items-center gap-3 rounded-2xl border px-3 py-4 shadow-lg',
                className,
            )}
        >
            <p className="text-second text-center text-sm">
                <Trans>Scan to get the app</Trans>
            </p>
            <DownloadAppQRCode value={value} size={120} className="p-2" />
        </div>
    );
});
