import { classNames } from '@dimensiondev/utils/classNames';

const PRIMARY_TAB_SKELETONS = [
    { key: 'first', className: 'w-20' },
    { key: 'second', className: 'w-12' },
    { key: 'third', className: 'w-24' },
    { key: 'fourth', className: 'w-14' },
    { key: 'fifth', className: 'w-12' },
] as const;

const SECONDARY_TAB_KEYS = ['first', 'second'] as const;

export function SubnavSkeleton() {
    return (
        <div className="animate-pulse overflow-hidden px-4" data-subnav-loading aria-hidden>
            <div className="flex h-[45px] items-center gap-5">
                {PRIMARY_TAB_SKELETONS.map(({ key, className }) => (
                    <div className={classNames('h-4 shrink-0 rounded bg-bg', className)} key={key} />
                ))}
            </div>
            <div className="mb-2 mt-3 flex h-[30px] items-center justify-between gap-2">
                <div className="flex gap-2">
                    {SECONDARY_TAB_KEYS.map((key) => (
                        <div className="h-[30px] w-16 rounded-md bg-bg" key={key} />
                    ))}
                </div>
                <div className="h-[30px] w-24 rounded-full bg-bg" />
            </div>
        </div>
    );
}
