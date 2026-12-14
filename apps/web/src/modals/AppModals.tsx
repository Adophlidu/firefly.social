'use client';

import { GachaFlowHost } from '#/components/Cards/Gacha/GachaFlowHost.js';
import { AddCustomERC20Modal } from '#/modals/AddCustomERC20Modal/AddCustomERC20Modal.js';
import { AddCustomERC20ModalRef } from '#/modals/AddCustomERC20Modal/refs.js';
import { AddWalletModal } from '#/modals/AddWalletModal/AddWalletModal.js';
import { AddWalletModalRef } from '#/modals/AddWalletModal/refs.js';
import { CardsDisclaimerModal } from '#/modals/CardsDisclaimerModal/CardsDisclaimerModal.js';
import { CardsDisclaimerModalRef } from '#/modals/CardsDisclaimerModal/refs.js';
import { CardViewerModal } from '#/modals/CardViewerModal/CardViewerModal.js';
import { CardViewerModalRef } from '#/modals/CardViewerModal/refs.js';
import { CollectArticleModal } from '#/modals/CollectArticleModal/CollectArticleModal.js';
import { CollectArticleModalRef } from '#/modals/CollectArticleModal/refs.js';
import { CollectPostModal } from '#/modals/CollectPostModal/CollectPostModal.js';
import { CollectPostModalRef } from '#/modals/CollectPostModal/refs.js';
import { ConfirmLeavingModal } from '#/modals/ConfirmLeavingModal/ConfirmLeavingModal.js';
import { ConfirmLeavingModalRef } from '#/modals/ConfirmLeavingModal/refs.js';
import { CreateFireflyAccountGuideModal } from '#/modals/CreateFireflyAccountGuideModal/CreateFireflyAccountGuideModal.js';
import { CreateFireflyAccountGuideModalRef } from '#/modals/CreateFireflyAccountGuideModal/refs.js';
import { EditCrossAtModal } from '#/modals/EditCrossAtModal/EditCrossAtModal.js';
import { EditCrossAtModalRef } from '#/modals/EditCrossAtModal/refs.js';
import { EditFireflyProfileModal } from '#/modals/EditFireflyProfileModal/EditFireflyProfileModal.js';
import { EditFireflyProfileModalRef } from '#/modals/EditFireflyProfileModal/refs.js';
import { EditProfileModal } from '#/modals/EditProfileModal/EditProfileModal.js';
import { EditProfileModalRef } from '#/modals/EditProfileModal/refs.js';
import { FrameViewerModal } from '#/modals/FrameViewerModal/FrameViewerModal.js';
import { FrameViewerModalRef } from '#/modals/FrameViewerModal/refs.js';
import { GachaBuybackSuccessModal } from '#/modals/GachaBuybackSuccessModal/GachaBuybackSuccessModal.js';
import { GachaBuybackSuccessModalRef } from '#/modals/GachaBuybackSuccessModal/refs.js';
import { GachaResultModal } from '#/modals/GachaResultModal/GachaResultModal.js';
import { GachaResultModalRef } from '#/modals/GachaResultModal/refs.js';
import { PerpsWeeklyRecapModal } from '#/modals/PerpsWeeklyRecapModal/PerpsWeeklyRecapModal.js';
import { PerpsWeeklyRecapModalRef } from '#/modals/PerpsWeeklyRecapModal/refs.js';
import { PostRestrictionModal } from '#/modals/PostRestrictionModal/PostRestrictionModal.js';
import { PostRestrictionModalRef } from '#/modals/PostRestrictionModal/refs.js';
import { PreviewMediaModal } from '#/modals/PreviewMediaModal/PreviewMediaModal.js';
import { PreviewMediaModalRef } from '#/modals/PreviewMediaModal/refs.js';
import { RecoveryPhraseModal } from '#/modals/RecoveryPhraseModal/RecoveryPhraseModal.js';
import { RecoveryPhraseModalRef } from '#/modals/RecoveryPhraseModal/refs.js';
import { RedPacketModal } from '#/modals/RedPacketModal/RedPacketModal.js';
import { RedPacketModalRef } from '#/modals/RedPacketModal/refs.js';
import { SchedulePostModalRef } from '#/modals/SchedulePostModal/refs.js';
import { SchedulePostModal } from '#/modals/SchedulePostModal/SchedulePostModal.js';
import { ShareImageModalRef } from '#/modals/ShareImageModal/refs.js';
import { ShareImageModal } from '#/modals/ShareImageModal/ShareImageModal.js';
import { TipsModalRef } from '#/modals/TipsModal/refs.js';
import { TipsModal } from '#/modals/TipsModal/TipsModal.js';
import { TokenSelectorModalRef } from '#/modals/TokenSelectorModal/refs.js';
import { TokenSelectorModal } from '#/modals/TokenSelectorModal/TokenSelectorModal.js';
import { VerifiedAddressModalRef } from '#/modals/VerifiedAddressModal/refs.js';
import { VerifiedAddressModal } from '#/modals/VerifiedAddressModal/VerifiedAddressModal.js';

/**
 * The deferred non-critical modal cluster: split into its own chunk and mounted
 * only after the first open of any modal in it (see `activateAppModals` and the
 * gate in `controllers/dispatchModalEvent.ts`), so the heavy dependencies these
 * modals pull in (red packet / tips / token selector) stay out of the eager
 * bundle. The composer has its own host (`ComposeModals.tsx`). Opens dispatched while unmounted are re-dispatched after the
 * cluster mounts.
 */
export function AppModals() {
    return (
        <>
            <AddCustomERC20Modal ref={AddCustomERC20ModalRef.register} />
            <AddWalletModal ref={AddWalletModalRef.register} />
            <CardViewerModal ref={CardViewerModalRef.register} />
            <CardsDisclaimerModal ref={CardsDisclaimerModalRef.register} />
            <CollectArticleModal ref={CollectArticleModalRef.register} />
            <CollectPostModal ref={CollectPostModalRef.register} />
            <ConfirmLeavingModal ref={ConfirmLeavingModalRef.register} />
            <CreateFireflyAccountGuideModal ref={CreateFireflyAccountGuideModalRef.register} />
            <EditCrossAtModal ref={EditCrossAtModalRef.register} />
            <EditFireflyProfileModal ref={EditFireflyProfileModalRef.register} />
            <EditProfileModal ref={EditProfileModalRef.register} />
            <FrameViewerModal ref={FrameViewerModalRef.register} />
            <GachaBuybackSuccessModal ref={GachaBuybackSuccessModalRef.register} />
            <GachaResultModal ref={GachaResultModalRef.register} />
            {/* The rip animation of a running pull; outlives the pack page. */}
            <GachaFlowHost />
            <PerpsWeeklyRecapModal ref={PerpsWeeklyRecapModalRef.register} />
            <PreviewMediaModal ref={PreviewMediaModalRef.register} />
            <PostRestrictionModal ref={PostRestrictionModalRef.register} />
            <RedPacketModal ref={RedPacketModalRef.register} />
            <SchedulePostModal ref={SchedulePostModalRef.register} />
            <ShareImageModal ref={ShareImageModalRef.register} />
            <TipsModal ref={TipsModalRef.register} />
            <TokenSelectorModal ref={TokenSelectorModalRef.register} />
            <RecoveryPhraseModal ref={RecoveryPhraseModalRef.register} />
            <VerifiedAddressModal ref={VerifiedAddressModalRef.register} />
        </>
    );
}
