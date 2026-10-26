import type { FireflyAccountProfile } from '@dimensiondev/types/firefly';
import { Loading } from '@dimensiondev/ui/Loading';
import { Modal } from '@dimensiondev/ui/Modal';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { EditFireflyProfileModalRefType } from '#/modals/EditFireflyProfileModal/refs.js';
import type { AllConnections } from '#/providers/types/Firefly.js';

interface Props {
    ref: React.Ref<EditFireflyProfileModalRefType>;
}

const EditFireflyProfileModalContent = dynamic(
    () =>
        import('#/modals/EditFireflyProfileModal/EditFireflyProfileModalContent.js').then(
            (m) => m.EditFireflyProfileModalContent,
        ),
    {
        ssr: false,
        // Matches the content's min height so the modal doesn't jump once loaded.
        loading: () => <Loading minHeight={366} />,
    },
);

export function EditFireflyProfileModal({ ref }: Props) {
    const [profile, setProfile] = useState<FireflyAccountProfile | undefined>(undefined);
    const [connections, setConnections] = useState<AllConnections | undefined>(undefined);
    const [open, dispatch] = useSingletonModal(ref, {
        name: 'edit-firefly-profile-modal',
        // Reset on open (not on close) so the form isn't re-rendered with cleared
        // data mid closing-animation, which briefly flashed validation errors.
        onOpen: (props) => {
            setProfile(props.profile ?? undefined);
            setConnections(props.connections);
        },
    });

    return (
        <Modal
            open={open}
            onClose={() => dispatch?.close()}
            title={<Trans>Edit Profile</Trans>}
            enableClose
            className="w-screen md:w-[455px]"
            dialogPanelClassName="flex-col"
            panelClassName="flex flex-col overflow-auto !px-4 !pb-4 pt-0 md:max-h-[800px]"
        >
            <EditFireflyProfileModalContent
                profile={profile}
                connections={connections}
                onClose={() => dispatch?.close()}
            />
        </Modal>
    );
}
