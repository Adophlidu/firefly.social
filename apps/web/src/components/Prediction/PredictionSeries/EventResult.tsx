import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { cn } from '@dimensiondev/utils/cn';
import { first } from 'lodash-es';

import type { BetsEventDataForUI } from '#/types/prediction.js';

interface EventResultProps {
    event: BetsEventDataForUI;
    className?: string;
}

export function EventResult({ event, className }: EventResultProps) {
    const market = first(event.markets);
    const outcome = market?.resolvedOutcomeId
        ? market.outcomes.find((o) => o.id === market.resolvedOutcomeId)?.label
        : undefined;
    const isUp = ['up'].includes(outcome?.toLowerCase() || '');

    if (!outcome) return null;

    return (
        <Badge tone={isUp ? 'success' : 'danger'} variant="solid" size="circle" className={className}>
            <ChevronDownIcon width={15} height={15} className={cn(isUp ? 'rotate-180' : '')} />
        </Badge>
    );
}
