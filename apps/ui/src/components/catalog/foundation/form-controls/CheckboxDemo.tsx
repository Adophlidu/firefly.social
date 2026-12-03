'use client';

import { Checkbox } from '@dimensiondev/ui/Checkbox';
import { memo } from 'react';

export const CheckboxDemo = memo(function CheckboxDemo() {
    return (
        <div className="flex items-center space-x-2">
            <Checkbox id="terms" />
            <label
                htmlFor="terms"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
                Accept terms and conditions
            </label>
        </div>
    );
});
