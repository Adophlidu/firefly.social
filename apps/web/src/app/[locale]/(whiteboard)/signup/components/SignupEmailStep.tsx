'use client';

import { LoginEmail } from '#/components/Login/LoginEmail.js';

interface SignupEmailStepProps {
    onConnected: () => void;
}

/**
 * The email form inside the signup card, in place of the login modal, which would stack a
 * dark dialog on the light card. `light` keeps the form on the card's theme in dark mode.
 */
export function SignupEmailStep({ onConnected }: SignupEmailStepProps) {
    return (
        // -mx-1 px-1: room for the focus ring, which overflow-y-auto would clip
        <div className="light no-scrollbar -mx-1 mt-6 min-h-0 flex-1 overflow-y-auto px-1">
            <LoginEmail className="w-full px-0 pb-2" onConnected={onConnected} />
        </div>
    );
}
