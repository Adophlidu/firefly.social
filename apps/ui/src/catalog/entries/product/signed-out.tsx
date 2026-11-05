import { DownloadAppQRCode } from '@dimensiondev/ui/signed-out/DownloadAppQRCode';
import { GetAppQRCodeCard } from '@dimensiondev/ui/signed-out/GetAppQRCodeCard';

import type { CatalogCategory } from '#/catalog/types.js';
import { RelevantPeopleCardDemo } from '#/components/catalog/product/signed-out/RelevantPeopleCardDemo.js';
import { SignInCardDemo } from '#/components/catalog/product/signed-out/SignInCardDemo.js';

export const signedOutCategory: CatalogCategory = {
    slug: 'signed-out',
    section: 'product',
    label: 'Signed-out',
    description:
        'Surfaces shown to signed-out visitors: the profile sidebar sign-in card, relevant people, the value-prop banner and the get-the-app QR code.',
    entries: [
        {
            slug: 'sign-in-card',
            title: 'Sign In Card',
            description:
                'Live @dimensiondev/ui/signed-out/SignInCard — the "Log in or sign up for Firefly" card in the signed-out profile sidebar. Presentational: the app wires each option to its own sign-in flow and passes loadingOption while one is in flight. Click an option to see its spinner.',
            examples: [
                {
                    label: 'Interactive',
                    render: <SignInCardDemo />,
                    usage: `import { SignInCard } from '@dimensiondev/ui/signed-out/SignInCard';

<SignInCard
  loadingOption={pendingOption}
  onGoogle={() => signIn('google')}
  onApple={() => signIn('apple')}
  onEmail={() => signIn('email')}
  onScanApp={openScanModal}
  onMoreOptions={openLoginModal}
/>`,
                },
                {
                    label: 'Loading',
                    description: 'An option whose sign-in is in flight shows a spinner.',
                    render: <SignInCardDemo loadingOption="google" />,
                    usage: `<SignInCard loadingOption="google" {...handlers} />`,
                },
            ],
        },
        {
            slug: 'relevant-people',
            title: 'Relevant People',
            description:
                'Live @dimensiondev/ui/signed-out/RelevantPeopleCard — the X-style "Relevant people" card under the sign-in card: avatar, name, handle, a bio clamped to three lines and a Follow button per person. Presentational: the app maps its profiles to RelevantPerson, renders rich bios itself and wires onFollow (signed out: sign in on the page). Click Follow.',
            examples: [
                {
                    label: 'Interactive',
                    render: <RelevantPeopleCardDemo />,
                    usage: `import { RelevantPeopleCard } from '@dimensiondev/ui/signed-out/RelevantPeopleCard';

<RelevantPeopleCard
  people={[{ id, displayName, handle, avatarUrl, bio: <BioMarkup>{bio}</BioMarkup> }]}
  onFollow={(person) => openLoginModal({ source })}
/>`,
                },
                {
                    label: 'Long bio',
                    description: 'The bio clamps at three lines.',
                    render: <RelevantPeopleCardDemo variant="long-bio" />,
                    usage: `<RelevantPeopleCard people={[{ ...person, bio: longBio }]} onFollow={onFollow} />`,
                },
                {
                    label: 'Loading',
                    description: 'Fixed-height skeleton while the profile loads.',
                    render: <RelevantPeopleCardDemo variant="loading" />,
                    usage: `import { RelevantPeopleCardSkeleton } from '@dimensiondev/ui/signed-out/RelevantPeopleCard';

<Suspense fallback={<RelevantPeopleCardSkeleton />}>…</Suspense>`,
                },
            ],
        },
        {
            slug: 'download-app-qr-code',
            title: 'Download App QR Code',
            description:
                'Live @dimensiondev/ui/signed-out/DownloadAppQRCode — the download-app link as a QR code with a monochrome Firefly logo in the middle. value defaults to the branch link that sends a phone to the App Store or Google Play; size scales the logo tile with it.',
            examples: [
                {
                    label: 'Default',
                    render: <DownloadAppQRCode />,
                    usage: `import { DownloadAppQRCode } from '@dimensiondev/ui/signed-out/DownloadAppQRCode';

<DownloadAppQRCode />`,
                },
                {
                    label: 'Small',
                    description: 'The size used inside the get-the-app card.',
                    render: <DownloadAppQRCode size={120} className="p-2" />,
                    usage: `<DownloadAppQRCode size={120} className="p-2" />`,
                },
            ],
        },
        {
            slug: 'get-app-qr-card',
            title: 'Get App QR Card',
            description:
                'Live @dimensiondev/ui/signed-out/GetAppQRCodeCard — the "Scan to get the app" card that apps/web pins to the bottom-right corner of signed-out profile pages on desktop. It stays until the visitor signs in. Dark mode draws the code white on black.',
            examples: [
                {
                    label: 'Default',
                    render: <GetAppQRCodeCard />,
                    usage: `import { GetAppQRCodeCard } from '@dimensiondev/ui/signed-out/GetAppQRCodeCard';

<GetAppQRCodeCard className="fixed bottom-6 right-6 z-10 hidden lg:flex" />`,
                },
            ],
        },
    ],
};
