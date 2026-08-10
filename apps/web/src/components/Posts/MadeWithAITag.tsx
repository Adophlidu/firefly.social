import { MadeWithAITag as GenericMadeWithAITag } from '@dimensiondev/ui/MadeWithAITag';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface MadeWithAITagProps {
    className?: string;
}

export const MadeWithAITag = memo(function MadeWithAITag({ className }: MadeWithAITagProps) {
    return (
        <GenericMadeWithAITag className={className}>
            <Trans>Made with AI</Trans>
        </GenericMadeWithAITag>
    );
});
