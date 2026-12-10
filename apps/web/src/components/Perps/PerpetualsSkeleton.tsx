import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';

import styles from '#/components/Perps/PerpsResponsive.module.css';

/**
 * Static placeholder for the Perpetuals route, rendered on the server. Used as the
 * `<Suspense>` fallback so the shell is always present in the initial HTML — even
 * if the route is ever statically rendered and `useSearchParams` in the page falls
 * back to client-side rendering for its subtree.
 */

const METRIC_KEYS = ['leverage', 'mark', 'oracle', 'change', 'volume', 'interest'] as const;
const BOOK_ROW_KEYS = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9'] as const;
const PANEL_ROW_KEYS = ['p0', 'p1', 'p2'] as const;

export function PerpetualsSkeleton() {
    return (
        <div className={styles.shell}>
            <div
                aria-hidden
                role="status"
                className={cn(styles.page, 'min-h-screen w-full overflow-x-hidden bg-primaryBottom')}
            >
                <header className={styles.pageHeader}>
                    <Skeleton className="h-6 w-28" />
                    <div className={styles.desktopHeaderSearch}>
                        <Skeleton className="h-9 w-full rounded-xl" />
                    </div>
                    <div className="flex items-center gap-2 justify-self-end">
                        <Skeleton className="h-9 w-16 max-sm:hidden" />
                        <Skeleton className="h-8 w-20" />
                    </div>
                </header>

                <div className={cn(styles.marketBar, 'border-b border-line')}>
                    <div className={styles.marketPrimary}>
                        <Skeleton className="h-8 w-40 shrink-0" />
                        <Skeleton className="h-8 w-20 shrink-0" />
                    </div>
                    <div className={styles.metricRail}>
                        {METRIC_KEYS.map((key) => (
                            <div key={key} className="flex shrink-0 flex-col gap-1 px-2">
                                <Skeleton className="h-3 w-14" />
                                <Skeleton className="h-4 w-16" />
                            </div>
                        ))}
                    </div>
                </div>

                <div className={styles.workspaceTabs}>
                    <Skeleton className="m-1 h-7" />
                    <Skeleton className="m-1 h-7" />
                </div>

                <div className={styles.workspace}>
                    <div className={cn(styles.workspacePane, styles.workspacePaneActive)}>
                        <div
                            className={cn(
                                styles.chart,
                                'flex min-w-0 flex-1 flex-col gap-3 border-b border-r border-line p-3',
                            )}
                        >
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="min-h-[300px] flex-1" />
                        </div>
                    </div>
                    <div className={styles.workspacePane}>
                        <div className={cn(styles.orderBook, 'flex shrink-0 flex-col border-y border-line')}>
                            <div className={styles.orderBookActions}>
                                <Skeleton className="h-11 w-full bg-successBg" />
                                <Skeleton className="h-11 w-full bg-failBg" />
                            </div>
                            <div className={cn(styles.orderBookBody, 'flex flex-col gap-1.5')}>
                                <Skeleton className="mb-1 h-6 w-full" />
                                <div className="flex flex-col gap-1.5">
                                    {BOOK_ROW_KEYS.map((key) => (
                                        <Skeleton key={key} className="h-4 w-full" />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className={cn(styles.accountPanel, 'px-4 pt-3')}>
                    <div className="flex gap-8 border-b border-line pb-3">
                        <Skeleton className="h-5 w-20" />
                        <Skeleton className="h-5 w-24" />
                        <Skeleton className="h-5 w-28" />
                    </div>
                    <div className="mt-4 flex flex-col gap-3">
                        {PANEL_ROW_KEYS.map((key) => (
                            <Skeleton key={key} className="h-10 w-full" />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
