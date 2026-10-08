'use client';

import AddIcon from '@dimensiondev/assets/add-small.svg';
import { type LoginSource, type SignupStep, Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { motion } from 'framer-motion';

import type { SignInWith } from '#/app/[locale]/(whiteboard)/signup/hooks/useSignupFlow.js';
import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { queryClient } from '#/configs/queryClient.js';
import { openAndWaitForCloseLoginModal } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

interface LoginButtonProps {
    source: LoginSource;
    /** chip: pill with icon + name; row: full-width bar (Figma "Google Account" / "Email") */
    variant?: 'chip' | 'row';
    /** the /signup step to come back to after a login that leaves the page */
    returnStep?: SignupStep;
    /**
     * Runs the login. The sign-in step passes the flow's `signInWith` so a new session is
     * followed by the post-login checks; a bind on a later step runs the login as is.
     */
    signInWith?: SignInWith;
}

function resolveLoginSourceLabel(source: LoginSource) {
    switch (source) {
        case Source.Google:
            return t`Google Account`;
        case Source.Apple:
            return t`Apple ID`;
        default:
            return resolveSourceName(source);
    }
}

const runAsIs: SignInWith = async (open) => {
    await open();
};

/** Sign in with, or bind, `source`; the login modal and the OAuth pages leave the connections stale. */
async function startLogin(source: LoginSource, returnStep?: SignupStep) {
    if (isSocialSource(source)) {
        await openAndWaitForCloseLoginModal({ source, options: { noBackButton: true } });
        await queryClient.refetchQueries({ queryKey: queryMyAllConnections.queryKey });
        return;
    }
    await startThirdPartyAuth(source, { returnStep, noBackButton: true });
}

export function LoginButton({ source, variant = 'chip', returnStep, signInWith = runAsIs }: LoginButtonProps) {
    const [{ loading }, login] = useAsyncFn(async () => {
        try {
            await signInWith(() => startLogin(source, returnStep));
        } catch (error) {
            const name = resolveSourceName(source);
            enqueueMessageFromError(error, t`Failed to connect on ${name}`);
            throw error;
        }
    }, [source, returnStep, signInWith]);

    const icon = isSocialSource(source) ? (
        <SocialSourceIcon colorful source={source} />
    ) : (
        <ProfileSourceIcon source={source} size={24} />
    );
    const label = resolveLoginSourceLabel(source);

    if (variant === 'row') {
        return (
            <motion.button
                whileTap={{ scale: 0.98 }}
                className="flex h-14 w-full items-center gap-3 rounded-2xl p-2"
                style={{ backgroundColor: 'rgba(124, 127, 163, 0.06)' }}
                disabled={loading}
                onClick={login}
                aria-label={`Add ${label}`}
            >
                <span className="flex size-10 shrink-0 items-center justify-center">{icon}</span>
                <span className="flex-1 text-left text-base font-medium text-[#171717]">{label}</span>
                <span className="flex size-10 shrink-0 items-center justify-center text-[#171717]">
                    {loading ? <LoadingIcon size={20} /> : <AddIcon width={20} height={20} />}
                </span>
            </motion.button>
        );
    }

    return (
        <motion.button
            whileTap={{ scale: 0.95 }}
            className={classNames('flex items-center rounded-3xl p-3', loading ? 'opacity-70' : '')}
            style={{ backgroundColor: 'rgba(124, 127, 163, 0.06)' }}
            disabled={loading}
            onClick={login}
            aria-label={`Add ${label}`}
        >
            {icon}
            <span className="ml-2 mr-4 whitespace-nowrap text-base font-medium text-[#171717]">{label}</span>
            <span className="flex size-6 items-center justify-center text-[#171717]">
                {loading ? <LoadingIcon size={14} /> : <AddIcon width={14} height={14} />}
            </span>
        </motion.button>
    );
}
