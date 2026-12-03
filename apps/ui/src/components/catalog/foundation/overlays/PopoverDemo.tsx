'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { PopoverContent, PopoverRoot, PopoverTrigger } from '@dimensiondev/ui/Popover';
import { memo, useState } from 'react';

export const PopoverDemo = memo(function PopoverDemo() {
    const [open, setOpen] = useState(false);

    return (
        <PopoverRoot open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                {/* ClickableButton-based buttons need enableDefault, or Radix never sees the click */}
                <ActionButton variant="secondary" size="md" className="inline-flex w-auto flex-none" enableDefault>
                    Open popover
                </ActionButton>
            </PopoverTrigger>
            <PopoverContent className="w-80">
                <div className="grid gap-4">
                    <div className="space-y-2">
                        <h4 className="font-medium leading-none">Dimensions</h4>
                        <p className="text-sm text-second">Set the dimensions for the layer.</p>
                    </div>
                    <div className="grid gap-2">
                        <div className="grid grid-cols-3 items-center gap-4">
                            <label htmlFor="width" className="text-sm">
                                Width
                            </label>
                            <input
                                id="width"
                                defaultValue="100%"
                                className="col-span-2 h-8 rounded-lg border border-line bg-bgModal px-3 text-sm"
                            />
                        </div>
                        <div className="grid grid-cols-3 items-center gap-4">
                            <label htmlFor="height" className="text-sm">
                                Height
                            </label>
                            <input
                                id="height"
                                defaultValue="25px"
                                className="col-span-2 h-8 rounded-lg border border-line bg-bgModal px-3 text-sm"
                            />
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </PopoverRoot>
    );
});
