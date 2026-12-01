import { getCurrentAvailableSources } from '#/helpers/getCurrentAvailableSources.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import { readTakeUsesOwnLens } from '#/store/useTakeAccountStore.js';
import type { ComposeType } from '#/types/compose.js';

/**
 * Write the open props into the (empty) compose stores. Shared by the compose
 * modal and the inline composer; the editor content, the router path and the
 * draft restore stay with the caller.
 */
export function applyComposeOpenProps(props: ComposeModalOpenProps): ComposeType {
    const store = useComposeStateStore.getState();
    const schedule = useComposeScheduleStateStore.getState();
    const { type, source, post, chars, channel, embeds, images, disabledSources, takeTags, takeAttributes } = props;
    const newType = type || 'compose';

    store.updateType(newType);
    store.updateAvailableSources(source ? (Array.isArray(source) ? source : [source]) : getCurrentAvailableSources());
    if (post) store.updateParentPost(post.source, post);
    if (post && newType !== 'compose') store.updateSealedSource(post.source);
    if (chars) store.updateChars(chars);
    if (disabledSources && disabledSources.length > 0) store.updateDisabledSources(disabledSources);
    if (channel) store.updateChannel(channel);
    if (props.isAnonymous) store.toggleAnonymous(true);
    // A Take or Take reply publishes from the user's own Lens account when they picked it, or have no Firefly Lens account.
    const ownLensTake = !!props.composeKind && !!props.useFireflyLensAccount && readTakeUsesOwnLens();
    store.updateUseFireflyLensAccount(!!props.useFireflyLensAccount && !ownLensTake);
    store.updateComposeKind(props.composeKind);
    if (takeTags) store.updateTakeTags(takeTags);
    if (takeAttributes) store.updateTakeAttributes(takeAttributes);
    if (props.lockThread) store.updateLockThread(true);
    embeds?.forEach((embedUrl) => store.addUrl(embedUrl));
    images?.forEach((image, index) => store.addImage(image, index));
    if (props.isFailedSchedulePost) store.updateIsFailedSchedulePost(true);
    if (props.disableSchedule) {
        schedule.clearScheduleTime();
        schedule.updateDisableSchedule(true);
    }
    return newType;
}
