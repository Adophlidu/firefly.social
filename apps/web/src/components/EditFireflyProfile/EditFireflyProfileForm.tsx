'use client';

import { ALLOWED_IMAGES_MIMES } from '@dimensiondev/constants/computed';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ErrorMessage } from '@dimensiondev/ui/ErrorMessage';
import { FormErrorText } from '@dimensiondev/ui/FormErrorText';
import { FormInput } from '@dimensiondev/ui/FormInput';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import { rootRouteId, useRouteContext, useRouter } from '@tanstack/react-router';
import { compact, first } from 'lodash-es';
import { useFormContext, useWatch } from 'react-hook-form';

import { Path } from '#/components/EditFireflyProfile/EditFireflyProfileRouter.js';
import type { EditFireflyProfileFromValues } from '#/components/EditFireflyProfile/EditFireflyProfileRouteRoot.js';
import { EditProfileAvatar } from '#/components/EditProfile/EditProfileAvatar.js';
import { FIREFLY_DISPLAY_NAME_REGEXP } from '#/constants/regexp.js';
import { openAndWaitForCloseImageEditorModal } from '#/controllers/openImageEditorModal.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { updateProfile } from '#/providers/firefly/endpoint/updateProfile.js';
import { captureEditProfileSuccessEvent } from '#/providers/telemetry/captureProfileActionEvent.js';
import type { FireflyProfileUpdateParams } from '#/providers/types/Firefly.js';
import { syncFireflyLensProfile } from '#/services/syncFireflyLensProfile.js';
import { uploadToS3 } from '#/services/uploadToS3.js';

export function EditFireflyProfileForm() {
    const { history } = useRouter();
    const queryClient = useQueryClient();
    const context = useRouteContext({ from: rootRouteId });

    const form = useFormContext<EditFireflyProfileFromValues>();
    const {
        handleSubmit,
        control,
        formState: { isSubmitting, isDirty, isValid, dirtyFields },
    } = form;
    const avatarValue = useWatch({ control, name: 'avatar' }) as File;
    const isAvatarMissing = !context.profile?.avatar && !avatarValue;

    const onSubmit = async (values: EditFireflyProfileFromValues) => {
        try {
            const params: FireflyProfileUpdateParams = {
                displayName: values.displayName,
            };
            if (values.avatar) params.avatar = await uploadToS3(values.avatar);
            await updateProfile(params);
            syncFireflyLensProfile({ displayName: values.displayName, avatar: params.avatar });
            await queryClient.refetchQueries({ queryKey: ['wallet-profiles'] });
            await queryClient.refetchQueries({ queryKey: ['allConnections'] });
            await queryClient.refetchQueries({ queryKey: ['firefly-profile'] });

            captureEditProfileSuccessEvent(
                compact([
                    dirtyFields.avatar ? 'change_avatar' : undefined,
                    dirtyFields.displayName ? 'change_nickname' : undefined,
                ]),
            );
            enqueueSuccessMessage(<Trans>Updated profile successfully</Trans>);
            context?.onClose?.();
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to update profile.</Trans>);
            throw error;
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-1 flex-col text-left">
            <div className="flex flex-col items-center p-4 text-center">
                <div className="mb-4">
                    <label htmlFor="avatar-upload" className="relative cursor-pointer">
                        <EditProfileAvatar pfp={context.profile?.avatar} name="avatar" size={120} />
                        <div className="absolute bottom-1 right-1 z-10 flex size-6 items-center justify-center rounded-full bg-main text-primaryBottom">
                            <EditSquareIcon className="size-3.5 shrink-0" />
                        </div>
                    </label>
                    <input
                        className="hidden"
                        type="file"
                        id="avatar-upload"
                        accept={ALLOWED_IMAGES_MIMES.join(', ')}
                        onChange={async (e) => {
                            const file = first(e.target.files);
                            if (!file) return;

                            const updatedFile = await openAndWaitForCloseImageEditorModal({
                                file,
                            });
                            if (!updatedFile) return;

                            form.setValue('avatar', updatedFile, {
                                shouldDirty: true,
                            });
                            history.replace(Path.Root);
                        }}
                    />
                    <div className="mt-1 h-5">
                        {isAvatarMissing ? (
                            <FormErrorText>
                                <Trans>Avatar is required.</Trans>
                            </FormErrorText>
                        ) : null}
                    </div>
                </div>
                <label htmlFor="display-name-input" className="mb-6 text-sm font-bold leading-[18px] text-main">
                    <Trans>Nickname</Trans>
                </label>
                <FormInput
                    id="display-name-input"
                    name="displayName"
                    className="w-full text-center"
                    placeholder={t`Enter your nickname on Firefly`}
                    options={{
                        required: true,
                        minLength: {
                            value: 1,
                            message: t`Display Name should not be blank`,
                        },
                        maxLength: {
                            value: 20,
                            message: t`Display Name should not exceed 20 characters`,
                        },
                        pattern: {
                            value: FIREFLY_DISPLAY_NAME_REGEXP,
                            message: t`Nickname must not contain restricted symbols`,
                        },
                    }}
                />
                <ErrorMessage name="displayName" className="mt-2" />
            </div>
            <div className="mt-auto flex w-full justify-end p-4 shadow-accountCardShadowLight">
                <ActionButton
                    enableDefault
                    enablePropagate
                    type="submit"
                    disabled={!isDirty || !isValid || isAvatarMissing}
                    loading={isSubmitting}
                    onlyLoading
                    loadingSize="sm"
                    className="w-[120px] flex-none"
                >
                    <Trans>Save</Trans>
                </ActionButton>
            </div>
        </form>
    );
}
