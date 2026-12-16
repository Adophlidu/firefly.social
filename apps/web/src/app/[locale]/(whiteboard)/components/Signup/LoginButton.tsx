'use client';

import GoogleIcon from '@dimensiondev/assets/google-small.svg';
import AppleIcon from '@dimensiondev/assets/login-apple.svg';
import BskyGlyph from '@dimensiondev/assets/login-bsky-glyph.svg';
import EmailIcon from '@dimensiondev/assets/login-email.svg';
import FarcasterGlyph from '@dimensiondev/assets/login-farcaster-glyph.svg';
import LensGlyph from '@dimensiondev/assets/login-lens-glyph.svg';
import TelegramIcon from '@dimensiondev/assets/login-telegram.svg';
import XGlyph from '@dimensiondev/assets/login-x-glyph.svg';
import { type LoginSource, type SignupStep, Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { ArrowRightIcon } from '@dimensiondev/icons/ArrowRightIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { t } from '@lingui/core/macro';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

import type { SignInWith } from '#/app/[locale]/(whiteboard)/signup/hooks/useSignupFlow.js';
import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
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
    /** Replaces the login, e.g. to show the email form inside the signup card instead of a modal. */
    onSelect?: () => void;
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

/**
 * Figma "More social options": a 24px disc in the network color with a 16px white glyph.
 * These are the signup page's own icons, on purpose not the site-wide `SocialSourceIcon`
 * set (different disc colors and glyph weights).
 */
function LoginChipIcon({ source }: { source: LoginSource }) {
    switch (source) {
        case Source.Twitter:
            return <LoginGlyphDisc className="bg-black" glyph={<XGlyph width={16} height={16} />} />;
        case Source.Lens:
            return <LoginGlyphDisc className="bg-[#00B641]" glyph={<LensGlyph width={16} height={16} />} />;
        case Source.Farcaster:
            return <LoginGlyphDisc className="bg-[#855DCD]" glyph={<FarcasterGlyph width={16} height={16} />} />;
        case Source.Bsky:
            return <LoginGlyphDisc className="bg-[#0A7AFF]" glyph={<BskyGlyph width={16} height={16} />} />;
        case Source.Telegram:
            return <TelegramIcon width={24} height={24} />;
        case Source.Apple:
            return <AppleIcon width={24} height={24} />;
        case Source.Google:
        case Source.Email:
            return <ProfileSourceIcon source={source} size={24} />;
        default:
            safeUnreachable(source);
            return null;
    }
}

function LoginGlyphDisc({ className, glyph }: { className: string; glyph: ReactNode }) {
    return (
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full', className)}>{glyph}</span>
    );
}

/** Figma row: Google sits in a 40px white disc; X and Email sit in 40px black discs. */
function LoginRowIcon({ source }: { source: LoginSource }) {
    if (source === Source.Google) {
        return (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white">
                <GoogleIcon width={25.333} height={24} />
            </span>
        );
    }
    if (source === Source.Email) return <EmailIcon width={40} height={40} />;
    if (source === Source.Twitter) {
        return (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-black">
                <XGlyph width={20} height={20} />
            </span>
        );
    }
    return (
        <span className="flex size-10 shrink-0 items-center justify-center">
            <LoginChipIcon source={source} />
        </span>
    );
}

const runAsIs: SignInWith = async (open) => {
    await open();
};

/**
 * Sign in with, or bind, `source`; the login modal and the OAuth pages leave the connections stale.
 * The sign-in step skips the refresh: the flow's checks fetch the connections themselves, under
 * the card's loading overlay, so awaiting it here only delays that overlay after the modal closes.
 */
async function startLogin(source: LoginSource, returnStep: SignupStep | undefined, refreshConnections: boolean) {
    if (isSocialSource(source)) {
        await openAndWaitForCloseLoginModal({ source, options: { noBackButton: true } });
        if (refreshConnections) await queryClient.refetchQueries({ queryKey: queryMyAllConnections.queryKey });
        return;
    }
    await startThirdPartyAuth(source, { returnStep, noBackButton: true });
}

export function LoginButton({ source, variant = 'chip', returnStep, signInWith, onSelect }: LoginButtonProps) {
    const [{ loading }, login] = useAsyncFn(async () => {
        if (onSelect) {
            onSelect();
            return;
        }
        try {
            await (signInWith ?? runAsIs)(() => startLogin(source, returnStep, !signInWith));
        } catch (error) {
            const name = resolveSourceName(source);
            enqueueMessageFromError(error, t`Failed to connect on ${name}`);
            throw error;
        }
    }, [source, returnStep, signInWith, onSelect]);

    const label = resolveLoginSourceLabel(source);

    if (variant === 'row') {
        return (
            <motion.button
                whileTap={{ scale: 0.98 }}
                // dims while the sign-in starts, e.g. the seconds before Google redirects (#11829 SU10)
                className={cn(
                    'flex h-14 w-full items-center gap-3 rounded-full bg-[#F6F8FA] p-2 transition-opacity',
                    loading ? 'opacity-70' : '',
                )}
                disabled={loading}
                onClick={login}
            >
                <LoginRowIcon source={source} />
                <span className="flex-1 text-left text-base font-medium text-[#171717]">{label}</span>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[#171717]">
                    {loading ? <LoadingIcon size="md" /> : <ArrowRightIcon width={20} height={20} aria-hidden />}
                </span>
            </motion.button>
        );
    }

    return (
        <motion.button
            whileTap={{ scale: 0.95 }}
            className={cn('flex items-center gap-4 rounded-3xl bg-[#F6F8FA] p-3', loading ? 'opacity-70' : '')}
            disabled={loading}
            onClick={login}
            aria-label={`Add ${label}`}
        >
            <span className="flex items-center gap-2">
                <LoginChipIcon source={source} />
                <span className="whitespace-nowrap text-base font-medium text-[#171717]">{label}</span>
            </span>
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-[#171717]">
                {loading ? <LoadingIcon size="sm" /> : <AddIcon width={14} height={14} />}
            </span>
        </motion.button>
    );
}
