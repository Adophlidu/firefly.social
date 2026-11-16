import type { CatalogCategory } from '#/catalog/types.js';
import { GridListInPageDemo } from '#/components/catalog/foundation/lists/GridListInPageDemo.js';
import { ListInPageDemo } from '#/components/catalog/foundation/lists/ListInPageDemo.js';
import { NewItemsBarDemo } from '#/components/catalog/foundation/lists/NewItemsBarDemo.js';
import { VirtualGridListDemo } from '#/components/catalog/foundation/lists/VirtualGridListDemo.js';
import { VirtualListDemo } from '#/components/catalog/foundation/lists/VirtualListDemo.js';
import { VirtualListFooterDemo } from '#/components/catalog/foundation/lists/VirtualListFooterDemo.js';

export const listsCategory: CatalogCategory = {
    slug: 'lists',
    section: 'foundation',
    label: 'Lists',
    description: 'Virtualized list and grid primitives, and infinite-scroll page shells built on react-virtuoso.',
    entries: [
        {
            slug: 'virtual-list',
            title: 'Virtual List',
            description:
                'Live @dimensiondev/ui/VirtualList — a react-virtuoso wrapper with mobile overscan tuning. Demo uses a fixed height instead of useWindowScroll to stay boxed.',
            examples: [
                {
                    render: <VirtualListDemo />,
                    usage: `import { VirtualList } from '@dimensiondev/ui/VirtualList';

<VirtualList
  useWindowScroll
  data={items}
  itemContent={(index, item) => <Row item={item} />}
/>`,
                },
            ],
        },
        {
            slug: 'virtual-grid-list',
            title: 'Virtual Grid List',
            description: 'Live @dimensiondev/ui/VirtualGridList — a react-virtuoso VirtuosoGrid wrapper.',
            examples: [
                {
                    render: <VirtualGridListDemo />,
                    usage: `import { VirtualGridList } from '@dimensiondev/ui/VirtualGridList';

<VirtualGridList
  useWindowScroll
  data={items}
  listClassName="grid grid-cols-3 gap-2"
  itemContent={(index, item) => <Cell item={item} />}
/>`,
                },
            ],
        },
        {
            slug: 'grid-list-in-page',
            title: 'Grid List In Page',
            description:
                'Live @dimensiondev/ui/GridListInPage — infinite-scroll grid page shell around VirtualGridList + VirtualListFooter, with a not-found state. noResultsMessage defaults to a <Trans>-built "There is no data available for display." when omitted (and NoResultsFallbackProps.message, if set, wins over both). Takes queryResult as a plain {data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching} shape (InfiniteQueryResultLike), not a hard @tanstack/react-query dependency. apps/web wraps this with the login-gate check (useIsLogin/NotLoginFallback) and scroll-position restoration (useGlobalState) — real app coupling, so those stay in components/GridListInPage.tsx as a thin wrapper passing loginFallback/VirtualGridListProps.initialTopMostItemIndex through.',
            examples: [
                {
                    render: <GridListInPageDemo />,
                    usage: `import { GridListInPage } from '@dimensiondev/ui/GridListInPage';

<GridListInPage
  queryResult={queryResult}
  loginFallback={!isLogin ? <LoginPrompt /> : undefined}
  noResultsMessage="No results."
  VirtualGridListProps={{ listClassName: 'grid grid-cols-3 gap-2', itemContent: (i, item) => <Cell item={item} /> }}
/>`,
                },
            ],
        },
        {
            slug: 'list-in-page',
            title: 'List In Page',
            description:
                'Live @dimensiondev/ui/ListInPage — infinite-scroll list page shell around VirtualList + VirtualListFooter, with a not-found state and scroll-position restore/snapshot callbacks the caller wires to its own store. noResultsMessage defaults the same way as GridListInPage. apps/web wraps this the same way as GridListInPage (login gate + useGlobalState-backed virtuosoState persistence) in components/ListInPage.tsx.',
            examples: [
                {
                    render: <ListInPageDemo />,
                    usage: `import { ListInPage } from '@dimensiondev/ui/ListInPage';

<ListInPage
  queryResult={queryResult}
  loginFallback={!isLogin ? <LoginPrompt /> : undefined}
  noResultsMessage="No results."
  restoreStateFrom={cachedSnapshot}
  onScrollStateSnapshot={(snapshot) => saveSnapshot(snapshot)}
  VirtualListProps={{ itemContent: (i, item) => <Row item={item} /> }}
/>`,
                },
            ],
        },
        {
            slug: 'new-items-bar',
            title: 'New Items Bar',
            description:
                'Live @dimensiondev/ui/NewItemsBar — the full-width "Show N posts" row. Lists get it through ListInPage\'s newItems prop, which puts it at the top of the list and, on click, swaps in the new items and scrolls the list top back under the sticky header (newItemsOffsetClassName sets --list-header-offset). useNewListItems from @dimensiondev/hooks polls the list\'s head page and returns the items to show.',
            examples: [
                {
                    render: <NewItemsBarDemo />,
                    usage: `import { useNewListItems } from '@dimensiondev/hooks/useNewListItems';
import { ListInPage } from '@dimensiondev/ui/ListInPage';

const { items, apply } = useNewListItems({ queryKey, select, current: queryResult.data, getKey });

<ListInPage
  queryResult={queryResult}
  newItems={{ count: items.length, onShow: apply }}
  newItemsOffsetClassName="[--list-header-offset:60px]"
  VirtualListProps={{ itemContent: (i, item) => <Row item={item} /> }}
/>`,
                },
            ],
        },
        {
            slug: 'virtual-list-footer',
            title: 'Virtual List Footer',
            description:
                'Live @dimensiondev/ui/VirtualListFooter and VirtualListFooterBottomText — Virtuoso Footer that shows a loading spinner while hasNextPage is true, then VirtualListFooterBottomText once the list is scrollable and there is no next page. Pass context via VirtualList (hasNextPage, fetchNextPage, itemsRendered, footerText); VirtualList injects virtualListId for scrollability detection. apps/web wraps this to default footerText to a <Trans>-built "You\'ve hit rock bottom."',
            examples: [
                {
                    label: 'Loading footer',
                    description: 'hasNextPage is true — the in-view spinner that triggers fetchNextPage.',
                    render: <VirtualListFooterDemo />,
                    usage: `import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { VirtualListFooter } from '@dimensiondev/ui/VirtualListFooter';

<VirtualList
  data={items}
  itemContent={(index, item) => <Row item={item} />}
  components={{ Footer: VirtualListFooter }}
  context={{
    hasNextPage,
    fetchNextPage,
    isFetching,
    itemsRendered: true,
    footerText: "You've hit rock bottom.",
  }}
/>`,
                },
                {
                    label: 'Bottom text',
                    description:
                        'hasNextPage is false and the list is scrollable — VirtualListFooter renders VirtualListFooterBottomText. The text component can also be used on its own.',
                    render: <VirtualListFooterDemo showBottomText />,
                    usage: `import { VirtualListFooterBottomText } from '@dimensiondev/ui/VirtualListFooterBottomText';

<VirtualListFooterBottomText text="You've hit rock bottom." />
<VirtualListFooterBottomText />`,
                },
            ],
        },
    ],
};
