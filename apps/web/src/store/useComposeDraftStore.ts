import { EMPTY_LIST } from '@dimensiondev/constants';
import type { SocialSource } from '@dimensiondev/enums';
import { DraftPostType } from '@dimensiondev/enums';
import type { Draft as WritableDraft } from 'immer';
import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createPersistStorage } from '#/helpers/createPersistStorage.js';
import { createSelectors } from '#/helpers/createSelector.js';
import { migrateComposeDraftPost } from '#/helpers/migrateComposeDraftPost.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import type { ComposeType, CompositePost } from '#/types/compose.js';

export interface Draft {
    draftId: string;
    createdAt: Date;
    availableProfiles: Profile[];
    scheduleTime?: Date;
    type: ComposeType;
    posts: CompositePost[];
    // tracking the currently editing post
    cursor: string;
    sealedSource?: SocialSource | null;
    // the fid when creating a draft.
    createBy?: string;
    draftType?: DraftPostType;
    cloudDraftId?: string;
    mediaAlert?: boolean;
}

interface ComposeDraftState {
    drafts: Draft[];
    getDrafts: (accountId?: string | null) => Draft[];
    addDraft: (draft: Draft) => void;
    removeDraft: (id: string) => void;
    removeTempDrafts: () => void;
}

const getCurrentAccountId = () => fireflySessionHolder.session?.profileId;

const useComposeStateBase = create<ComposeDraftState, [['zustand/persist', unknown], ['zustand/immer', never]]>(
    persist(
        immer<ComposeDraftState>((set, get) => ({
            drafts: EMPTY_LIST,
            getDrafts: () => {
                const key = getCurrentAccountId();
                return get().drafts.filter((draft) => !draft.createBy || draft.createBy === key);
            },
            addDraft: (draft: Draft) =>
                set((state) => {
                    const newDraft = draft.createBy ? draft : { ...draft, createBy: getCurrentAccountId() };
                    const index = state.drafts.findIndex((x) =>
                        newDraft.draftType === DraftPostType.LocalTemp
                            ? x.draftType === DraftPostType.LocalTemp
                            : x.draftId === newDraft.draftId,
                    );
                    if (index === -1) {
                        state.drafts = [...state.drafts, newDraft] as Array<WritableDraft<Draft>>;
                    } else {
                        state.drafts = [
                            ...state.drafts.slice(0, index),
                            newDraft,
                            ...state.drafts.slice(index + 1),
                        ] as Array<WritableDraft<Draft>>;
                    }
                }),
            removeDraft: (draftId: string) => {
                set((state) => {
                    state.drafts = state.drafts.filter((x) => x.draftId !== draftId);
                });
            },
            removeTempDrafts: () => {
                set((state) => {
                    state.drafts = state.drafts.filter((x) => x.draftType !== DraftPostType.LocalTemp);
                });
            },
        })),
        {
            storage: createPersistStorage<{ drafts: Draft[] }>('firefly-compose-state'),
            partialize: (state) => ({ drafts: state.drafts }),
            name: 'firefly-compose-state',
            version: 2,
            migrate(persistedState, version) {
                if (!persistedState) return { drafts: EMPTY_LIST };
                const state = persistedState as { drafts: Draft[] };
                // Version 2 renamed the Take carrier fields of each compose post and added its kind.
                if (version < 2) {
                    return {
                        drafts: (state.drafts ?? EMPTY_LIST).map((draft) => ({
                            ...draft,
                            posts: draft.posts.map((post) => migrateComposeDraftPost(post, draft.type)),
                        })),
                    };
                }
                return state;
            },
        },
    ),
);

const useComposeDraftStateStore = createSelectors(useComposeStateBase);

export function useComposeDraftState() {
    const { drafts, removeDraft, getDrafts, removeTempDrafts, addDraft } = useComposeDraftStateStore();
    const { currentProfileSession } = useFireflyProfileStore();

    const result = useMemo(() => getDrafts(), [drafts, currentProfileSession?.profileId, getDrafts]);

    return {
        drafts: result,
        addDraft,
        removeDraft,
        removeTempDrafts,
    };
}
