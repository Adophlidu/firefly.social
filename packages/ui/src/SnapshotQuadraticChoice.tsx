import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { SubtractIcon } from '@dimensiondev/icons/SubtractIcon';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

export interface SnapshotQuadraticChoiceProps {
    label: string;
    quantity: number;
    disabled?: boolean;
    onChange: (quantity: number) => void;
    total: number;
}

export const SnapshotQuadraticChoice = memo<SnapshotQuadraticChoiceProps>(function SnapshotQuadraticChoice({
    label,
    quantity,
    disabled = false,
    total,
    onChange,
}) {
    const { t } = useLingui();
    const percentage = total ? (quantity / total) * 100 : 0;

    return (
        <ClickableArea
            className={cn(
                'flex min-h-9 w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-1.5 transition-colors',
                {
                    'hover:border-highlight': !disabled,
                    'border-secondaryLine text-main': !quantity,
                    'border-highlight bg-highlight/10 text-highlight': !!quantity,
                    'cursor-default opacity-40': disabled,
                },
            )}
        >
            <span className="flex-1 truncate pr-2 text-sm font-bold leading-[18px]">{label}</span>

            <div className="flex shrink-0 items-center gap-[6px]">
                <div
                    className={cn('flex min-w-[100px] items-center justify-between rounded-full', {
                        'bg-bg03': !quantity,
                        'bg-highlight bg-opacity-20': !!quantity,
                    })}
                >
                    <button
                        type="button"
                        aria-label={t`Remove one vote for ${label}`}
                        disabled={!quantity}
                        className={cn(
                            'focus-visible:ring-highlight flex size-6 items-center justify-center rounded-full outline-none focus-visible:ring-2',
                            {
                                'bg-[#acacae] opacity-40': !quantity,
                                'bg-highlight bg-opacity-20': !!quantity,
                            },
                        )}
                        onClick={() => {
                            if (!quantity) return;
                            onChange(quantity - 1);
                        }}
                    >
                        <SubtractIcon width={10} height={10} />
                    </button>
                    <span className="font-bold">{quantity}</span>
                    <button
                        type="button"
                        aria-label={t`Add one vote for ${label}`}
                        className={cn(
                            'focus-visible:ring-highlight flex size-6 items-center justify-center rounded-full outline-none focus-visible:ring-2',
                            {
                                'bg-[#acacae]': !quantity,
                                'bg-highlight bg-opacity-20': !!quantity,
                            },
                        )}
                        onClick={() => {
                            onChange(quantity + 1);
                        }}
                    >
                        <AddIcon width={10} height={10} />
                    </button>
                </div>
                <div className="w-10 text-right text-sm font-bold leading-[18px]">{Math.round(percentage)}%</div>
            </div>
        </ClickableArea>
    );
});
