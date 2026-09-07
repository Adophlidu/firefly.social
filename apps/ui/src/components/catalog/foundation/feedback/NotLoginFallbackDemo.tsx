'use client';

import { Source } from '@dimensiondev/enums';
import { NotLoginFallback } from '@dimensiondev/ui/NotLoginFallback';
import { memo } from 'react';

import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const NotLoginFallbackDemo = memo(function NotLoginFallbackDemo() {
    return (
        <>
            <Swatch label="social (X)">
                <div className="w-[320px] overflow-hidden rounded-2xl border border-secondaryLine">
                    <NotLoginFallback source={Source.Twitter} sourceName="X" onAction={() => {}} />
                </div>
            </Swatch>
            <Swatch label="connecting (X)">
                <div className="w-[320px] overflow-hidden rounded-2xl border border-secondaryLine">
                    <NotLoginFallback source={Source.Twitter} sourceName="X" connecting onAction={() => {}} />
                </div>
            </Swatch>
            <Swatch label="wallet">
                <div className="w-[320px] overflow-hidden rounded-2xl border border-secondaryLine">
                    <NotLoginFallback source={Source.Wallet} sourceName="Wallets" onAction={() => {}} />
                </div>
            </Swatch>
            <Swatch label="non-social (Posts)">
                <div className="w-[320px] overflow-hidden rounded-2xl border border-secondaryLine">
                    <NotLoginFallback source={Source.Posts} sourceName="Posts" onAction={() => {}} />
                </div>
            </Swatch>
        </>
    );
});
