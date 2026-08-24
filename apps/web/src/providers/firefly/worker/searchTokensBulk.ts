import { tokenWorker } from '@dimensiondev/workers-client';
import type { TokenWithMarket } from '@dimensiondev/workers-token';

export async function searchTokensBulk(searchKeyword: string, fuzzy?: boolean): Promise<TokenWithMarket[]> {
    const res = await tokenWorker.token['search-bulk'].$get({
        query: { keyword: searchKeyword, fuzzy: fuzzy?.toString() as 'true' | 'false' | undefined },
    });
    if (!res.ok) throw new Error('Failed to search tokens');
    const json = await res.json();
    if (!json.success) throw new Error('Failed to search tokens');
    return json.data;
}
