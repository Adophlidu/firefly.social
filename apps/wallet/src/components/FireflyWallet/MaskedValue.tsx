import { useAtomValue } from 'jotai';
import { memo, type ReactNode } from 'react';

import { walletPrivacyMaskedAtom } from '#/store/walletPrivacy.js';

interface Props {
    children: ReactNode;
    className?: string;
}

/**
 * Renders children (a formatted amount) unless the wallet privacy mask is on,
 * in which case it renders "****". The wrapper element is rendered in both
 * states so spacing/typography classes apply consistently — switching the mask
 * must not shift the layout.
 */
export const MaskedValue = memo(function MaskedValue({ children, className }: Props) {
    const masked = useAtomValue(walletPrivacyMaskedAtom);
    return (
        <div className={className}>
            {masked ? <span className="block select-none tabular-nums">****</span> : children}
        </div>
    );
});
