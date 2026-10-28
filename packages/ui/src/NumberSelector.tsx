import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { useMemo, useRef } from 'react';

interface NumberSelectorProps {
    value: number;
    label: string;
    numbers:
        | number[]
        | {
              min: number;
              max: number;
          };
    className?: string;
    disabled?: boolean;
    onChange: (value: number) => void;
}

export function NumberSelector({ value, label, numbers, onChange, className, disabled = false }: NumberSelectorProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    const options = useMemo(
        () =>
            Array.isArray(numbers)
                ? numbers
                : Array.from({ length: numbers.max - numbers.min + 1 }, (_, i) => i + numbers.min),
        [numbers],
    );

    return (
        <Popover as="div" className={cn('relative', className)}>
            {({ open, close }) => {
                if (open && panelRef.current) {
                    const selectedEl = panelRef.current.children[value - options[0]];
                    selectedEl?.scrollIntoView({ block: 'center' });
                }
                return (
                    <>
                        <PopoverButton
                            disabled={disabled}
                            className={cn(
                                'bg-lightBg w-full rounded-md border border-transparent px-2 py-1.5 md:rounded-2xl md:px-3 md:py-2.5',
                                disabled ? 'opacity-50' : '',
                                open ? 'border-second' : '',
                            )}
                        >
                            <div className="text-second text-small text-left">{label}</div>
                            <div className="mt-1 flex items-center justify-between">
                                <span className="text-lightMain text-base font-bold md:text-lg">{value}</span>
                                <ChevronDownIcon
                                    width={24}
                                    height={24}
                                    className={cn('text-second', open ? 'rotate-180' : '')}
                                />
                            </div>
                        </PopoverButton>
                        <PopoverPanel
                            className="bg-lightBottom text-medium shadow-popover dark:border-line dark:bg-darkBottom absolute bottom-full right-0 flex max-h-[200px] w-full -translate-y-2 flex-col gap-2 overflow-y-auto rounded-lg py-3 transition duration-200 ease-out data-[closed]:translate-y-1 data-[closed]:opacity-0 data-[closed]:duration-150 data-[closed]:ease-in md:max-h-[300px] dark:border dark:shadow-none"
                            transition
                            ref={panelRef}
                        >
                            {options.map((option) => (
                                <ClickableButton
                                    key={option}
                                    className={cn(
                                        'text-lightMain h-6 cursor-pointer text-center text-base font-bold leading-6',
                                        value === option ? 'bg-lightBg' : '',
                                    )}
                                    onClick={() => {
                                        onChange(option);
                                        close();
                                    }}
                                    aria-label={`Select ${label} ${option}`}
                                >
                                    {option}
                                </ClickableButton>
                            ))}
                        </PopoverPanel>
                    </>
                );
            }}
        </Popover>
    );
}
