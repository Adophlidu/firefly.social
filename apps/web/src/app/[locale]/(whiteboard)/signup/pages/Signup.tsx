'use client';

import '#/styles/signup.css';

import { SIGNUP_AUDIO_ID } from '@dimensiondev/constants/static';
import { SignupStep } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { AnimatePresence } from 'framer-motion';

import { type SignupFlow, useSignupFlow } from '#/app/[locale]/(whiteboard)/signup/hooks/useSignupFlow.js';
import { AccountForm } from '#/app/[locale]/(whiteboard)/signup/pages/AccountForm.js';
import { AddEmailPage } from '#/app/[locale]/(whiteboard)/signup/pages/AddEmailPage.js';
import { ConnectAccountsPage } from '#/app/[locale]/(whiteboard)/signup/pages/ConnectAccountsPage.js';
import { GuidePage } from '#/app/[locale]/(whiteboard)/signup/pages/GuidePage.js';
import { PageBackground } from '#/app/[locale]/(whiteboard)/signup/pages/PageBackground.js';
import { SocialLoginPage } from '#/app/[locale]/(whiteboard)/signup/pages/SocialLoginPage.js';
import { SuccessPage } from '#/app/[locale]/(whiteboard)/signup/pages/SuccessPage.js';

function renderStep(flow: SignupFlow) {
    // the checks and the form go back to the check shown before them, when there is one
    const onBack = flow.previousStep ? flow.goBack : undefined;

    switch (flow.step) {
        case SignupStep.Welcome:
            return <GuidePage busy={flow.busy} onSignIn={() => flow.goTo(SignupStep.LoginSocialPlatform)} />;
        case SignupStep.LoginSocialPlatform:
            return (
                <SocialLoginPage
                    busy={flow.busy}
                    error={flow.resolveError}
                    onRetry={flow.retry}
                    onBack={() => flow.goTo(SignupStep.Welcome)}
                    onSignIn={flow.signInWith}
                />
            );
        case SignupStep.AddEmail:
            return <AddEmailPage busy={flow.busy} onBack={onBack} onNext={flow.advance} />;
        case SignupStep.ConnectAccounts:
            return <ConnectAccountsPage busy={flow.busy} onBack={onBack} onNext={flow.advance} />;
        case SignupStep.CreateAccountForm:
            return <AccountForm onBack={onBack} onCompleted={flow.completeProfile} />;
        case SignupStep.Success:
            return flow.outcome ? <SuccessPage outcome={flow.outcome} onExplore={flow.leave} /> : null;
        default:
            safeUnreachable(flow.step);
            return null;
    }
}

export function Signup() {
    const flow = useSignupFlow();

    return (
        <PageBackground step={flow.step}>
            <AnimatePresence mode="wait">{renderStep(flow)}</AnimatePresence>
            {/* preload="none": the 2.4MB track only plays on the Success step; play() triggers the fetch */}
            <audio src="/music/so-happy-with-my-8-bit-game-301275.mp3" preload="none" loop muted id={SIGNUP_AUDIO_ID} />
        </PageBackground>
    );
}
