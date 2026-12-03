'use client';

import { Checkbox } from '@dimensiondev/ui/Checkbox';
import { memo, useState } from 'react';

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

export const CheckboxIndeterminateDemo = memo(function CheckboxIndeterminateDemo() {
    const [items, setItems] = useState({ email: true, push: false });
    const values = Object.values(items);
    const checkedCount = values.filter(Boolean).length;
    // A parent checkbox that mirrors its children: checked={true | false | 'indeterminate'}
    const parentChecked = checkedCount === values.length ? true : checkedCount === 0 ? false : 'indeterminate';

    return (
        <div className="grid gap-3">
            <div className="flex items-center space-x-2">
                <Checkbox
                    id="select-all"
                    checked={parentChecked}
                    onCheckedChange={(checked) => setItems({ email: checked === true, push: checked === true })}
                />
                <label htmlFor="select-all" className="text-sm font-medium leading-none">
                    Select all
                </label>
            </div>
            <div className="grid gap-3 pl-6">
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="notify-email"
                        checked={items.email}
                        onCheckedChange={(checked) => setItems((prev) => ({ ...prev, email: checked === true }))}
                    />
                    <label htmlFor="notify-email" className="text-sm leading-none">
                        Email notifications
                    </label>
                </div>
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="notify-push"
                        checked={items.push}
                        onCheckedChange={(checked) => setItems((prev) => ({ ...prev, push: checked === true }))}
                    />
                    <label htmlFor="notify-push" className="text-sm leading-none">
                        Push notifications
                    </label>
                </div>
            </div>
        </div>
    );
});
