'use client';

import { Trans } from '@lingui/react/macro';

import { OrbQrLogin } from '#/components/Login/OrbQrLogin.js';
import { closeLoginModal } from '#/controllers/openLoginModal.js';
import { Link } from '#/esm/Link.js';

export const OrbViewBeforeLoad = () => {
    return {
        title: <Trans>Sign in with Orb App</Trans>,
    };
};

export function OrbView() {
    return (
        <div className="box-border flex flex-col rounded-xl p-6 pt-0 md:w-[500px]">
            <div className="text-center text-xs leading-4 text-second">
                <Trans>
                    Scan the QR code with the <span className="font-bold">Camera app</span> <br />
                    and give <span className="font-bold">edit permission</span> to sign in instantly
                </Trans>
            </div>
            <div className="mt-6">
                <OrbQrLogin onSuccess={closeLoginModal} onConflict={closeLoginModal} />
            </div>
            <div className="mt-4 text-center text-xs leading-4 text-second">
                <Trans>Powered by</Trans>
                <Link href="https://orb.club/" className="mx-[2px] font-bold text-highlight">
                    Orb
                </Link>
            </div>
        </div>
    );
}
