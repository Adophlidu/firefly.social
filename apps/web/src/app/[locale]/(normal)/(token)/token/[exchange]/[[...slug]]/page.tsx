import { connection } from 'next/server.js';
import { Suspense } from 'react';

import TokenPageLoading from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/loading.js';
import { TokenCategoryPage } from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/TokenCategoryPage.js';
import type { TokenPageProps } from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/types.js';

async function TokenCategoryPageContent(props: TokenPageProps) {
    await connection();
    return <TokenCategoryPage {...props} />;
}

export default function Page(props: TokenPageProps) {
    return (
        <Suspense fallback={<TokenPageLoading />}>
            <TokenCategoryPageContent {...props} />
        </Suspense>
    );
}
