import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';

import { PageHeading } from '#/components/catalog/PageHeading.js';
import { CheckIcon, CloseIcon, CopyIcon, LeftArrowIcon } from '#/components/catalog/real-icons.js';
import { Section } from '#/components/catalog/Section.js';
import { Swatch } from '#/components/catalog/Swatch.js';

export default function ButtonsPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Buttons & Actions"
                description="Action Button and Clickable Button render the real @dimensiondev/ui components. The rest is a static style reference only — no click handlers or state are wired up. Classes and icons are copied from IconButton.tsx, RemoveButton.tsx, and CopyTextButton.tsx."
            />

            <Section
                title="Action Button"
                description="Live @dimensiondev/ui/ActionButton — full-width buttons used for primary flows and confirmations."
            >
                <Swatch label="primary">
                    <ActionButton variant="primary">Continue</ActionButton>
                </Swatch>
                <Swatch label="secondary">
                    <ActionButton variant="secondary">Cancel</ActionButton>
                </Swatch>
                <Swatch label="danger">
                    <ActionButton variant="danger">Delete</ActionButton>
                </Swatch>
                <Swatch label="disabled">
                    <ActionButton variant="primary" disabled>
                        Continue
                    </ActionButton>
                </Swatch>
            </Section>

            <Section
                title="Icon Button"
                description="rounded p-1 hover:bg-lightBg — each carries a tooltip in production."
            >
                <Swatch label="default">
                    <button className="rounded p-1 hover:bg-lightBg" aria-label="Close">
                        <CloseIcon className="size-6 text-main" />
                    </button>
                </Swatch>
                <Swatch label="back">
                    <button className="rounded p-1 hover:bg-lightBg" aria-label="Back">
                        <LeftArrowIcon className="size-6 text-main" />
                    </button>
                </Swatch>
            </Section>

            <Section
                title="Clickable Button"
                description="Live @dimensiondev/ui/ClickableButton — bare button primitive other buttons are built on top of."
            >
                <Swatch label="default">
                    <ClickableButton className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
                        Action
                    </ClickableButton>
                </Swatch>
                <Swatch label="loading">
                    <ClickableButton loading className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
                        Action
                    </ClickableButton>
                </Swatch>
                <Swatch label="disabled">
                    <ClickableButton disabled className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
                        Action
                    </ClickableButton>
                </Swatch>
            </Section>

            <Section
                title="Copy Text Button"
                description="Toggles from the copy icon to a text-highlight check after copying."
            >
                <Swatch label="idle">
                    <button className="p-1" aria-label="Copy">
                        <CopyIcon className="size-3.5" />
                    </button>
                </Swatch>
                <Swatch label="copied">
                    <button className="p-1" aria-label="Copied">
                        <CheckIcon className="size-3.5 text-highlight" />
                    </button>
                </Swatch>
            </Section>

            <Section
                title="Remove Button"
                description="A CloseButton wrapped in a circular bg-gray-500 chip — shown on hover over removable items."
            >
                <Swatch label="default">
                    <button
                        className="inline-flex size-6 items-center justify-center rounded-full bg-gray-500"
                        aria-label="Remove"
                    >
                        <CloseIcon className="size-4 text-white" />
                    </button>
                </Swatch>
            </Section>
        </main>
    );
}
