import type { SearchType } from '@dimensiondev/enums';
import type { SearchProps } from '@dimensiondev/types';

import { redirect, RedirectType } from '#/esm/navigation/server.js';
import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';

type Props = SearchProps<{ q?: string; type?: SearchType }>;

export default async function Page(props: Props) {
    const searchParams = await props.searchParams;
    const q = searchParams.q || '';
    const type = searchParams.type;

    redirect(resolveSearchUrl(q, type ?? undefined), RedirectType.replace);
}
