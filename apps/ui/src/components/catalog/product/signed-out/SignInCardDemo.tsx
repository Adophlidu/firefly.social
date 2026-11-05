'use client';

import { SignInCard, type SignInCardOption } from '@dimensiondev/ui/signed-out/SignInCard';
import { memo, useState } from 'react';

const noop = () => {};

interface Props {
    /** Show one option's spinner without clicking. */
    loadingOption?: SignInCardOption;
}

export const SignInCardDemo = memo(function SignInCardDemo({ loadingOption }: Props) {
    const [pending, setPending] = useState<SignInCardOption | undefined>(loadingOption);

    // Clicking an option shows its spinner for a moment, as the app does while the flow starts.
    const start = (option: SignInCardOption) => {
        setPending(option);
        setTimeout(() => setPending(loadingOption), 1500);
    };

    return (
        <div className="w-full max-w-sm">
            <SignInCard
                loadingOption={pending}
                onGoogle={() => start('google')}
                onApple={() => start('apple')}
                onEmail={() => start('email')}
                onScanApp={noop}
                onMoreOptions={noop}
            />
        </div>
    );
});
