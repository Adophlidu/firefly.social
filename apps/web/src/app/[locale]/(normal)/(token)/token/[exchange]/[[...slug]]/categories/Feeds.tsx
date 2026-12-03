import { useRouter } from '@bprogress/next';
import { SORTED_TOKEN_FEEDS_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { SearchType, Source } from '@dimensiondev/enums';
import { DisableScrollRestoreContext } from '@dimensiondev/ui/DisableScrollRestore';
import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { cn } from '@dimensiondev/utils/cn';
import { compact } from 'lodash-es';
import { type ReadonlyURLSearchParams, useSearchParams } from 'next/navigation.js';
import { type HTMLProps, memo, Suspense, useMemo, useState, useTransition } from 'react';

import TokenPageLoading from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/loading.js';
import { SearchNoResultsMessage } from '#/components/Search/SearchNoResultsMessage.js';
import { SearchPostList } from '#/components/Search/SearchPostList.js';
import { Link } from '#/esm/Link.js';
import { usePathname } from '#/esm/navigation.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useTokenDetailProfileClickCapture } from '#/hooks/useTokenDetailProfileClickCapture.js';

interface Props extends HTMLProps<HTMLDivElement> {
    chainId: number | undefined;
    address?: string;
    symbol: string;
    name?: string;
}

function resolveTab(pathname: string, params: ReadonlyURLSearchParams, source: string) {
    const newParams = new URLSearchParams(params);
    newParams.set('source', source);
    return `${pathname}?${newParams.toString()}`;
}

export const Feeds = memo<Props>(function Feeds({ address, symbol, name, ...props }) {
    const params = useSearchParams();
    const paramSource = params.get('source') as SocialSource | null;
    const pathname = usePathname();
    const { onClickCapture } = useTokenDetailProfileClickCapture();

    const [isPending, startTransition] = useTransition();
    const [pendingSource, setPendingSource] = useState<Source>();
    const sources = SORTED_TOKEN_FEEDS_SOURCES;
    const defaultSource = paramSource && sources.includes(paramSource) ? paramSource : null;
    const source = (isPending && pendingSource) || defaultSource || sources[0];

    const keywords = useMemo(() => {
        const text = symbol === '[invalid]' ? name : symbol;
        if (!text) return address || [];
        const includesSpace = text.trim().includes(' ');
        if (includesSpace && [Source.Lens, Source.Bsky].includes(source)) return address || [];
        // Only search by name for twitter/Lens
        return compact([
            includesSpace ? `"${text}"` : `$${symbol}`,
            [Source.Twitter, Source.Lens].includes(source) ? null : address,
        ]);
    }, [address, symbol, name, source]);

    const router = useRouter();

    return (
        <div {...props} onClickCapture={onClickCapture} className={cn('flex grow flex-col gap-2', props.className)}>
            <FilterChips className="shrink-0">
                {sources.map((x) => (
                    <FilterChip
                        key={x}
                        component={Link}
                        className="h-7 min-w-10 shrink-0 justify-center gap-1.5 rounded-full px-3 text-xs font-medium leading-none"
                        href={resolveTab(pathname, params, x)}
                        selected={source === x}
                        onClick={(e) => {
                            e.preventDefault();
                            setPendingSource(x);
                            startTransition(() => {
                                router.replace(resolveTab(pathname, params, x), { showProgress: false });
                            });
                        }}
                    >
                        {resolveSourceName(x)}
                    </FilterChip>
                ))}
            </FilterChips>
            <Suspense
                fallback={
                    <div className="flex grow flex-col">
                        <TokenPageLoading />
                    </div>
                }
            >
                <DisableScrollRestoreContext value>
                    <SearchPostList
                        keyword={keywords}
                        searchType={SearchType.Posts}
                        source={source}
                        loading={<TokenPageLoading />}
                        pageSize={10}
                        emptyMessage={<SearchNoResultsMessage keyword={keywords[0]} />}
                    />
                </DisableScrollRestoreContext>
            </Suspense>
        </div>
    );
});
