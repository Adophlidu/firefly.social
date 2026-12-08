import { cn } from '@dimensiondev/utils/cn';
import { Description, Field, Label } from '@headlessui/react';
import { memo, type ReactNode } from 'react';

export interface SettingRowProps {
    title: ReactNode;
    /** Wraps onto as many lines as it needs; never truncated next to the control. */
    description?: ReactNode;
    /** A Switch, checkbox or button; it keeps its size and stays vertically centred. */
    control: ReactNode;
    className?: string;
}

/**
 * One settings line: title and description on the left, the control on the right.
 * Field names a Switch or Checkbox after the title; `passive` keeps a tap on the text from toggling it.
 */
export const SettingRow = memo(function SettingRow({ title, description, control, className }: SettingRowProps) {
    return (
        <Field className={cn('flex items-center gap-3', className)}>
            <div className="min-w-0 flex-1">
                <Label as="p" passive className="text-main break-words text-base font-bold">
                    {title}
                </Label>
                {description ? (
                    <Description as="p" className="text-second text-medium mt-1 break-words">
                        {description}
                    </Description>
                ) : null}
            </div>
            <div className="flex shrink-0 items-center">{control}</div>
        </Field>
    );
});
