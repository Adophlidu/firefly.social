'use client';

import { ALLOWED_IMAGES_MIMES, EDIT_PROFILE_FIELDS } from '@dimensiondev/constants/computed';
import { ProfileEditableField } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { ErrorMessage } from '@dimensiondev/ui/ErrorMessage';
import { FormInput } from '@dimensiondev/ui/FormInput';
import { FormInputContainer } from '@dimensiondev/ui/FormInputContainer';
import { FormTextarea } from '@dimensiondev/ui/FormTextarea';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { first } from 'lodash-es';
import { memo } from 'react';
import { useFormContext } from 'react-hook-form';

import { EditProfileAvatar } from '#/components/EditProfile/EditProfileAvatar.js';
import {
    MAX_PROFILE_BIO_SIZE,
    MAX_PROFILE_DISPLAY_NAME_SIZE,
    MAX_PROFILE_LOCATION_SIZE,
    MAX_PROFILE_WEBSITE_SIZE,
    MIN_PROFILE_BIO_SIZE,
} from '#/constants/limitation.js';
import { URL_INPUT_REGEX } from '#/constants/regexp.js';
import { openAndWaitForCloseImageEditorModal } from '#/controllers/openImageEditorModal.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import type { Profile, ProfileEditable } from '#/providers/types/SocialMedia.js';
import { resolveLengthCalculator } from '#/services/resolveLengthCalculator.js';
import { updateProfile } from '#/services/updateProfile.js';
import { uploadProfileAvatar } from '#/services/uploadProfileAvatar.js';

function FormField({ field, profile }: { field: ProfileEditableField; profile: Profile }) {
    const resolveLengthCalculatorFn = resolveLengthCalculator(profile.source);
    switch (field) {
        case ProfileEditableField.DisplayName:
            const maxDisplayNameSize = MAX_PROFILE_DISPLAY_NAME_SIZE[profile.source] ?? 0;
            return (
                <div className="space-y-1.5">
                    <div className="flex w-full flex-row items-center space-x-1">
                        <label className="min-w-[110px] text-sm font-bold text-main">
                            <Trans>Display Name</Trans>
                        </label>
                        <FormInputContainer name="displayName" className="flex-1">
                            <FormInput
                                name="displayName"
                                options={{
                                    required: true,
                                    minLength: {
                                        value: 1,
                                        message: t`Display Name should not be blank`,
                                    },
                                    validate(value: string) {
                                        if (resolveLengthCalculatorFn(value) > maxDisplayNameSize) {
                                            return t`Display Name should not exceed ${maxDisplayNameSize} characters`;
                                        }
                                        return true;
                                    },
                                }}
                            />
                        </FormInputContainer>
                    </div>
                    <ErrorMessage name="displayName" className="ml-[114px]" />
                </div>
            );
        case ProfileEditableField.Website:
            const maxWebsiteSize = MAX_PROFILE_WEBSITE_SIZE[profile.source] ?? 0;
            return (
                <div className="space-y-1.5">
                    <div className="flex w-full flex-row items-center space-x-1">
                        <label className="min-w-[110px] text-sm font-bold text-main">
                            <Trans>Website</Trans>
                        </label>
                        <FormInputContainer name="website" className="flex-1">
                            <FormInput<{ website: string }>
                                name="website"
                                options={{
                                    setValueAs(value: string) {
                                        if (!value) return '';
                                        return parseUrl(value)?.toString();
                                    },
                                    pattern: {
                                        value: URL_INPUT_REGEX,
                                        message: t`Invalid website format`,
                                    },
                                    maxLength: {
                                        value: maxWebsiteSize,
                                        message: t`Website should not exceed ${maxWebsiteSize} characters`,
                                    },
                                }}
                            />
                        </FormInputContainer>
                    </div>
                    <ErrorMessage name="website" className="ml-[114px]" />
                </div>
            );
        case ProfileEditableField.Location:
            const maxLocationSize = MAX_PROFILE_LOCATION_SIZE[profile.source] ?? 0;
            return (
                <div className="space-y-1.5">
                    <div className="flex w-full flex-row items-center space-x-1">
                        <label className="min-w-[110px] text-sm font-bold text-main">
                            <Trans>Location</Trans>
                        </label>
                        <FormInputContainer name="location" className="flex-1">
                            <FormInput
                                name="location"
                                options={{
                                    validate(value: string) {
                                        if (resolveLengthCalculatorFn(value) > maxLocationSize) {
                                            return t`Location should not exceed ${maxLocationSize} characters`;
                                        }
                                        return true;
                                    },
                                }}
                            />
                        </FormInputContainer>
                    </div>
                    <ErrorMessage name="location" className="ml-[114px]" />
                </div>
            );
        case ProfileEditableField.Bio:
            const maxBioSize = MAX_PROFILE_BIO_SIZE[profile.source] ?? 0;
            const minBioSize = MIN_PROFILE_BIO_SIZE[profile.source] ?? 0;
            return (
                <div className="space-y-1.5">
                    <div className="flex w-full flex-row items-start space-x-1">
                        <label className="h-12 min-w-[110px] text-sm font-bold leading-[3rem] text-main">
                            <Trans>Bio</Trans>
                        </label>
                        <FormInputContainer name="bio" className="h-[100px] flex-1">
                            <FormTextarea
                                name="bio"
                                className="no-scrollbar h-[100px] resize-none"
                                options={{
                                    validate(value: string) {
                                        const length = resolveLengthCalculatorFn(value);
                                        if (length < minBioSize) {
                                            return t`Bio should be at least ${minBioSize} characters`;
                                        }
                                        if (length > maxBioSize) {
                                            return t`Bio should not exceed ${maxBioSize} characters`;
                                        }
                                        return true;
                                    },
                                }}
                            />
                        </FormInputContainer>
                    </div>
                    <ErrorMessage name="bio" className="ml-[114px]" />
                </div>
            );
        default:
            safeUnreachable(field);
            return null;
    }
}

interface EditProfileFormProps {
    profile: Profile;
    onClose: () => void;
}

export interface ProfileFormValues extends Omit<ProfileEditable, 'pfp'> {
    pfp?: File;
}

export const EditProfileForm = memo<EditProfileFormProps>(function EditProfileForm({ profile, onClose }) {
    const form = useFormContext<ProfileFormValues>();

    const {
        handleSubmit,
        formState: { isSubmitting, isDirty, isValid },
    } = form;

    const onSubmit = async (values: ProfileFormValues) => {
        try {
            const pfp = values.pfp ? await uploadProfileAvatar(profile.source, values.pfp) : profile.pfp;
            await updateProfile(profile, { ...values, pfp });
            onClose?.();
            enqueueSuccessMessage(<Trans>Updated profile successfully</Trans>);
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to update profile.</Trans>);
            throw error;
        }
    };

    const fields = EDIT_PROFILE_FIELDS[profile.source] ?? [];

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 w-full flex-1 flex-col text-left">
            <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
                <div className="flex w-full items-center gap-4">
                    <EditProfileAvatar pfp={profile.pfp} name="pfp" />
                    <div className="flex flex-col space-y-2 text-left text-main">
                        <div className="text-[20px] font-bold">@{getProfileDisplayHandle(profile)}</div>
                        <label
                            htmlFor="pfp-upload"
                            className="block cursor-pointer rounded-lg font-bold leading-5 text-highlight"
                        >
                            <Trans>Upload photo</Trans>
                        </label>
                        <input
                            id="pfp-upload"
                            type="file"
                            className="hidden"
                            accept={ALLOWED_IMAGES_MIMES.join(', ')}
                            onChange={async (e) => {
                                const file = first(e.target.files);
                                if (!file) return;

                                const updatedFile = await openAndWaitForCloseImageEditorModal({
                                    file,
                                });
                                if (!updatedFile) return;

                                form.setValue('pfp', updatedFile, {
                                    shouldDirty: true,
                                });
                            }}
                        />
                    </div>
                </div>
                {fields.map((field) => (
                    <FormField key={field} field={field} profile={profile} />
                ))}
            </div>
            <div className="flex w-full shrink-0 justify-end px-4 pb-4">
                <ClickableButton
                    enableDefault
                    enablePropagate
                    type="submit"
                    disabled={!isDirty || !isValid || isSubmitting}
                    className="flex h-10 w-[120px] items-center justify-center rounded-full bg-main text-medium font-bold leading-10 text-primaryBottom"
                >
                    {isSubmitting ? <LoadingIcon size="sm" /> : <Trans>Save</Trans>}
                </ClickableButton>
            </div>
        </form>
    );
});
