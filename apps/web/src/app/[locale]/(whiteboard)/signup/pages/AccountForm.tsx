'use client';

import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { cn } from '@dimensiondev/utils/cn';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { trimify } from '@dimensiondev/utils/trimify';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { compact, first } from 'lodash-es';
import { useCallback, useMemo, useState } from 'react';

import { type AvatarConfig, AvatarSelector } from '#/app/[locale]/(whiteboard)/components/Signup/AvatarSelector.js';
import { Card } from '#/app/[locale]/(whiteboard)/components/Signup/Card.js';
import { LoadingBar } from '#/app/[locale]/(whiteboard)/components/Signup/LoadingBar.js';
import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SquareButton } from '#/app/[locale]/(whiteboard)/components/Signup/SquareButton.js';
import type { CreatedProfile } from '#/app/[locale]/(whiteboard)/signup/hooks/useSignupFlow.js';
import { FIREFLY_DISPLAY_NAME_REGEXP } from '#/constants/regexp.js';
import { downloadUrlWithProxy } from '#/helpers/downloadMediaObjects.js';
import { enqueueErrorMessage, enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { updateProfile } from '#/providers/firefly/endpoint/updateProfile.js';
import { autoCreateLensAccount } from '#/services/account.js';
import { uploadToS3 } from '#/services/uploadToS3.js';

interface AccountFormProps {
    /** undefined when there is no earlier check step to go back to: the profile is mandatory */
    onBack?: () => void;
    onCompleted: (profile: CreatedProfile) => void;
}

function checkNickname(nickname: string) {
    if (!nickname) return null;

    if (nickname.length < 1) {
        return <Trans>Display Name should not be blank</Trans>;
    }

    if (nickname.length > 20) {
        return <Trans>Display Name should not exceed 20 characters</Trans>;
    }

    if (!FIREFLY_DISPLAY_NAME_REGEXP.test(nickname)) {
        return <Trans>Nickname must not contain restricted symbols</Trans>;
    }

    return null;
}

export function AccountForm({ onBack, onCompleted }: AccountFormProps) {
    const profilesAll = useCurrentProfilesAll();
    const availableProfiles = useMemo(
        () =>
            compact(
                ([Source.Twitter, Source.Farcaster, Source.Lens, Source.Bsky] as const).map((source) => {
                    const profile = profilesAll[source];
                    return profile?.displayName && profile.pfp ? profile : null;
                }),
            ),
        [profilesAll],
    );

    const firstAvailableProfile = first(availableProfiles);
    const [nickname, setNickname] = useState(firstAvailableProfile?.displayName || '');
    const [avatar, setAvatar] = useState<AvatarConfig>({
        url: firstAvailableProfile?.pfp || getStampAvatarByProfileId(Source.Firefly, crypto.randomUUID()),
        file: null,
        type: firstAvailableProfile?.pfp ? 'pfp' : 'random',
    });

    const onAvatarChange = useCallback((newConfig: AvatarConfig, name?: string) => {
        setAvatar(() => ({
            ...newConfig,
            file: newConfig.type !== 'custom' ? null : newConfig.file,
        }));

        if (name) {
            setNickname(name);
        }
    }, []);

    const [{ loading }, setNicknameAndAvatar] = useAsyncFn(async () => {
        try {
            let avatarFile = avatar.type === 'custom' ? avatar.file : null;
            if (avatar.type !== 'custom') {
                // A generated or social avatar is fetched from a host we do not control (stamp, the
                // social network's CDN). Its outage must not block the account: the profile is
                // created without an avatar, which the user can set later.
                avatarFile =
                    (await runInSafeAsync(() =>
                        downloadUrlWithProxy(avatar.url, `avatar-${crypto.randomUUID()}.jpg`),
                    )) ?? null;
            } else if (!avatarFile) {
                enqueueErrorMessage(<Trans>Failed to read avatar file, please try again.</Trans>);
                return;
            }

            const s3Url = avatarFile ? await uploadToS3(avatarFile) : undefined;
            await updateProfile({
                displayName: nickname,
                avatar: s3Url,
            });
            // auto-create & bind a Lens account now that the Firefly profile
            // (nickname + avatar) exists; tolerate failures and never retry.
            await runInSafeAsync(() =>
                autoCreateLensAccount({
                    displayName: nickname,
                    avatarUrl: s3Url,
                }),
            );
            onCompleted({ nickname, avatar: s3Url ?? '' });
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to create Firefly profile.</Trans>);
            throw error;
        }
    }, [avatar, nickname, onCompleted]);

    const nicknameError = useMemo(() => checkNickname(nickname), [nickname]);
    const canGoNext =
        !!trimify(nickname) && (avatar.type === 'custom' ? !!avatar.file : !!avatar.url) && !nicknameError;

    return (
        <ShadowInAndOut className="absolute inset-0 z-1 flex items-center justify-center">
            <Card>
                {loading ? (
                    <div className="absolute inset-0 z-10 flex items-center justify-center">
                        <LoadingBar />
                    </div>
                ) : (
                    <div className="no-scrollbar flex h-full flex-col justify-between overflow-y-auto p-3 pt-0 md:p-12 md:pt-0">
                        <div className="w-full">
                            <div className="sticky top-0 z-1 flex h-9 items-center bg-white pt-3 md:h-[72px] md:pt-12">
                                {onBack ? (
                                    <BackButton
                                        className="-m-1.5 hover:bg-black/5 active:bg-black/5"
                                        IconProps={{ className: 'text-[#171717]' }}
                                        onClick={onBack}
                                    />
                                ) : null}
                            </div>
                            <div className="mt-6 text-center">
                                <h1 className="text-2xl font-semibold text-[#171717]">
                                    <Trans>Set up your Profile</Trans>
                                </h1>
                                <p className="mt-2 px-6 text-sm font-medium text-[#6b6b6b]">
                                    <Trans>
                                        Choose an avatar and nickname to represent you across the Firefly social
                                        network.
                                    </Trans>
                                </p>
                            </div>
                            <AvatarSelector
                                avatar={avatar.url}
                                avatarType={avatar.type}
                                profiles={availableProfiles}
                                onChange={onAvatarChange}
                            />
                            <div className="mx-auto mt-6 w-full max-w-72">
                                <label htmlFor="firefly-nickname" className="text-sm font-medium text-[#171717]">
                                    <Trans>Nickname</Trans>
                                </label>
                                <br />
                                <input
                                    id="firefly-nickname"
                                    value={nickname}
                                    className={cn(
                                        'mt-2 h-12 w-full rounded-lg border border-transparent px-3 text-[#171717] outline-0 focus:outline-0 focus:ring-0',
                                        !nickname ? 'focus:border-danger' : 'focus:border-highlight',
                                    )}
                                    style={{
                                        backgroundColor: 'rgba(124, 127, 163, 0.08)',
                                    }}
                                    placeholder={t`Enter your nickname on Firefly`}
                                    onChange={(e) => setNickname(trimify(e.target.value))}
                                    minLength={1}
                                    autoComplete="off"
                                    spellCheck="false"
                                />
                                <p
                                    className={cn(
                                        'mt-2 h-4 text-xs font-medium',
                                        nicknameError ? 'text-danger' : 'text-[#6b6b6b]',
                                    )}
                                >
                                    {nicknameError ?? <Trans>Shown on your profile. Up to 20 characters.</Trans>}
                                </p>
                            </div>
                        </div>
                        <div className="mt-2 w-full text-center md:mt-0">
                            <SquareButton disabled={!canGoNext} onClick={setNicknameAndAvatar}>
                                <span className="text-base font-medium">
                                    <Trans>Done</Trans>
                                </span>
                            </SquareButton>
                        </div>
                    </div>
                )}
            </Card>
        </ShadowInAndOut>
    );
}
