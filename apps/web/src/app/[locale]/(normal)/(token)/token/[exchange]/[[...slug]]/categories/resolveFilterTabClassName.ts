import { SELECTED_CHIP_CLASSES } from '@dimensiondev/ui/selectedChipClasses';
import { cn } from '@dimensiondev/utils/cn';

// Secondary filter pills under the token category tabs (holders ranges, tx filters, post sources).
export function resolveFilterTabClassName(selected: boolean) {
    return cn(
        'flex h-7 min-w-10 shrink-0 cursor-pointer list-none items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium leading-none transition-colors',
        selected ? SELECTED_CHIP_CLASSES : 'bg-thirdMain text-second hover:bg-highlight/10 hover:text-highlight',
    );
}
