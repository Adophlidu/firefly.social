'use client';

import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { FormInput } from '@dimensiondev/ui/FormInput';
import { FormInputContainer } from '@dimensiondev/ui/FormInputContainer';
import { FormTextarea } from '@dimensiondev/ui/FormTextarea';
import { Input } from '@dimensiondev/ui/Input';
import { ModalBody } from '@dimensiondev/ui/ModalBody';
import { ModalFooter } from '@dimensiondev/ui/ModalFooter';
import { ModalPanel } from '@dimensiondev/ui/ModalPanel';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { memo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

/**
 * A modal surface (bg-bgModal) holding the standard fields. Every field fills with bg-bg, so it
 * stays visible on the white light-mode panel; the footer is a plain ModalFooter with no shadow.
 * Drawn statically: the real ModalTitle needs a Dialog ancestor.
 */
export const ModalWithFieldsDemo = memo(function ModalWithFieldsDemo() {
    const methods = useForm({ defaultValues: { displayName: 'catalog demo', bio: '' } });
    return (
        <FormProvider {...methods}>
            <ModalPanel size="sm" className="shadow-popover max-md:max-h-none max-md:rounded-xl">
                <div className="p-4 text-center text-lg font-bold leading-snug">Edit details</div>
                <ModalBody className="flex flex-col gap-4">
                    <label className="flex flex-col gap-2">
                        <span className="text-sm font-bold">Display name</span>
                        <FormInputContainer name="displayName" maxLength={20}>
                            <FormInput name="displayName" options={{ maxLength: 20 }} />
                        </FormInputContainer>
                    </label>
                    <label className="flex flex-col gap-2">
                        <span className="text-sm font-bold">Bio</span>
                        <FormTextarea name="bio" placeholder="Bio" rows={3} />
                    </label>
                    <div className="flex h-12 items-center gap-x-2 rounded-2xl border border-transparent bg-bg px-4 focus-within:outline-1 focus-within:ring-2 focus-within:ring-highlight">
                        <Input
                            placeholder="0.00"
                            inputMode="decimal"
                            aria-label="Amount"
                            className="min-w-0 flex-1 border-0 bg-transparent px-0 text-base placeholder:text-secondary focus:border-0 focus:outline-0 focus:ring-0"
                        />
                        <ClickableButton className="flex shrink-0 items-center gap-x-1.5 rounded-lg px-2 py-1 text-main hover:bg-lightBg">
                            <TokenIcon name="Ethereum" size={24} disableBadge />
                            <span className="text-sm font-bold leading-[18px]">ETH</span>
                            <ChevronDownIcon className="size-5 shrink-0" />
                        </ClickableButton>
                    </div>
                    <div className="flex gap-2">
                        <ClickableButton className="flex w-full gap-3 rounded-2xl bg-bg px-4 py-3 text-main">
                            <CalendarIcon width={24} height={24} />
                            <span>Dec 3</span>
                        </ClickableButton>
                        <ClickableButton className="flex w-full gap-3 rounded-2xl bg-bg px-4 py-3 text-main">
                            <ClockIcon width={24} height={24} />
                            <span>09:30 AM</span>
                        </ClickableButton>
                    </div>
                </ModalBody>
                <ModalFooter>
                    <ActionButton>Save</ActionButton>
                </ModalFooter>
            </ModalPanel>
        </FormProvider>
    );
});
