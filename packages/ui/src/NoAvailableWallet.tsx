import { memo, type ReactNode } from 'react';

export const NoAvailableWallet = memo(function NoAvailableWallet({ children }: { children: ReactNode }) {
    return <div className="h-[156px] leading-[18px]">{children}</div>;
});
