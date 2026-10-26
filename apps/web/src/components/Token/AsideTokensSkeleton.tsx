'use client';

import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { memo } from 'react';

import { useIsLogin } from '#/hooks/useIsLogin.js';

interface Props {
    loginRequired?: boolean;
}

export const AsideTokensSkeleton = memo<Props>(function AsideTokensSkeleton({ loginRequired }) {
    const isLogin = useIsLogin();
    if (!isLogin && loginRequired) return null;

    return <Skeleton className="h-[386.5px] flex-col gap-2 rounded-xl" />;
});
