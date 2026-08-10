import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { HackedButton as GenericHackedButton } from '@dimensiondev/ui/HackedButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface HackedButtonProps extends Omit<ClickableButtonProps, 'children'> {}

export const HackedButton = memo(function HackedButton({ className }: HackedButtonProps) {
    return (
        <GenericHackedButton className={className}>
            <Trans>Hack / Phish</Trans>
        </GenericHackedButton>
    );
});
