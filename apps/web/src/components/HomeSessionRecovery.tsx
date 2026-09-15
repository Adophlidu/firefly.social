'use client';

import { Source } from '@dimensiondev/enums';
import { memo, useEffect } from 'react';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { writeHomeSessionHint } from '#/helpers/homeSessionHint.js';

/** Signed-out state after HomeAccessReadyBoundary has restored and validated the real store. */
export const HomeSessionRecovery = memo(function HomeSessionRecovery() {
    useEffect(() => {
        writeHomeSessionHint('0');
    }, []);

    return <NotLoginFallback source={Source.Posts} />;
});
