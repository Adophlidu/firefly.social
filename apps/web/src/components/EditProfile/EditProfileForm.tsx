'use client';

import { ALLOWED_IMAGES_MIMES, EDIT_PROFILE_FIELDS } from '@dimensiondev/constants/computed';
import { ProfileEditableField } from '@dimensiondev/enums';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ErrorMessage } from '@dimensiondev/ui/ErrorMessage';
import { FormField } from '@dimensiondev/ui/FormField';
import { FormInput } from '@dimensiondev/ui/FormInput';
import { FormInputContainer } from '@dimensiondev/ui/FormInputContainer';
import { FormTextarea } from '@dimensiondev/ui/FormTextarea';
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

function EditProfileField({ field, profile }: { field: ProfileEditableField; profile: Profile }) {
    const resolveLengthCalculatorFn = resolveLengthCalculator(profile.source);
    switch (field) {
        case ProfileEditableField.DisplayName:
            const maxDisplayNameSize = MAX_PROFILE_DISPLAY_NAME_SIZE[profile.source] ?? 0;
            return (
                <FormField
                    labelClassName="font-bold"
                    name="displayName"
                    id="edit-profile-displayName"
                    label={<Trans>Display Name</Trans>}
                    className="gap-1.5"
                    error={<ErrorMessage name="displayName" />}
                >
                    <FormInputContainer name="displayName">
                        <FormInput
                            className="px-4"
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
                </FormField>
            );
        case ProfileEditableField.Website:
            const maxWebsiteSize = MAX_PROFILE_WEBSITE_SIZE[profile.source] ?? 0;
            return (
                <FormField
                    labelClassName="font-bold"
                    name="website"
                    id="edit-profile-website"
                    label={<Trans>Website</Trans>}
                    className="gap-1.5"
                    error={<ErrorMessage name="website" />}
                >
                    <FormInputContainer name="website">
                        <FormInput<{ website: string }>
                            className="px-4"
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
                </FormField>
            );
        case ProfileEditableField.Location:
            const maxLocationSize = MAX_PROFILE_LOCATION_SIZE[profile.source] ?? 0;
            return (
                <FormField
                    labelClassName="font-bold"
                    name="location"
                    id="edit-profile-location"
                    label={<Trans>Location</Trans>}
                    className="gap-1.5"
                    error={<ErrorMessage name="location" />}
                >
                    <FormInputContainer name="location">
                        <FormInput
                            className="px-4"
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
                </FormField>
            );
        case ProfileEditableField.Bio:
            const maxBioSize = MAX_PROFILE_BIO_SIZE[profile.source] ?? 0;
            const minBioSize = MIN_PROFILE_BIO_SIZE[profile.source] ?? 0;
            return (
                <FormField
                    labelClassName="font-bold"
                    name="bio"
                    id="edit-profile-bio"
                    label={<Trans>Bio</Trans>}
                    className="gap-1.5"
                    error={<ErrorMessage name="bio" />}
                >
                    <FormInputContainer name="bio" className="h-[100px]">
                        <FormTextarea
                            name="bio"
                            className="no-scrollbar h-[100px] resize-none px-4 py-3"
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
                </FormField>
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
                    <EditProfileField key={field} field={field} profile={profile} />
                ))}
            </div>
            <div className="flex w-full shrink-0 justify-end px-4 pb-safe-offset-4">
                <ActionButton
                    enableDefault
                    enablePropagate
                    type="submit"
                    disabled={!isDirty || !isValid}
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
});
