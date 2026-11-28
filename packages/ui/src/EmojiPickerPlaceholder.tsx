import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { memo } from 'react';

export const EmojiPickerPlaceholder = memo(function EmojiPickerPlaceholder() {
    return (
        <div className="bg-primaryBottom flex h-[300px] w-[350px] max-w-full items-center justify-center rounded-lg md:max-w-none dark:bg-[#222222]">
            <LoadingIcon />
        </div>
    );
});
