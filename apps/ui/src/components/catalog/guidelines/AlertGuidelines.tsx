import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { DemoAlert } from '#/components/catalog/guidelines/AlertSpecimens.js';
import { Section } from '#/components/chrome/Section.js';

export const ALERT_RULES: readonly GuidelineRule[] = [
    {
        title: 'AlertAction holds the call to action only',
        detail: (
            <>
                One <code>ActionButton size=&quot;sm&quot;</code> (or a pair). It sits in a right column from 480px and
                wraps under the text below that.
            </>
        ),
    },
    {
        title: 'A dismissible alert closes with AlertDismiss',
        detail: (
            <>
                <code>AlertDismiss</code> is the close button, pinned to the top-right corner at every width; the alert
                reserves room for it so the text never runs underneath. Pass an accessible <code>label</code> such as
                &quot;Dismiss&quot;. Never put a close <code>IconButton</code> inside <code>AlertAction</code>: on a
                phone it wraps under the text next to the call to action.
            </>
        ),
    },
];

export function AlertGuidelines() {
    return (
        <>
            <RuleList rules={ALERT_RULES} />
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="AlertDismiss in the top-right corner, the CTA in AlertAction.">
                    <DemoAlert />
                </Specimen>
                <Specimen verdict="dont" caption="A close IconButton inside AlertAction, next to the CTA.">
                    <DemoAlert dismissInAction />
                </Specimen>
            </Section>
        </>
    );
}
