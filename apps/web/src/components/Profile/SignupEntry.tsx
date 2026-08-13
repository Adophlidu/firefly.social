'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { memo, type MouseEvent } from 'react';

import { openSignupModal } from '#/controllers/openSignupModal.js';
import { captureSocialSignupEntryClickEvent } from '#/providers/telemetry/captureSocialAccountSignupEvent.js';

interface SignupEntryProps extends ClickableButtonProps {
    source: SocialSource;
}

export const SignupEntry = memo<SignupEntryProps>(function SignupEntry({ source, children, onClick, ...rest }) {
    const [{ loading }, handleSignup] = useAsyncFn(
        async (event: MouseEvent<HTMLButtonElement>) => {
            onClick?.(event);

            captureSocialSignupEntryClickEvent(source);
            openSignupModal({ source });
        },
        [source, onClick],
    );

    return (
        <ClickableButton {...rest} disabled={loading || rest.disabled} onClick={handleSignup}>
            {children}
        </ClickableButton>
    );
});
