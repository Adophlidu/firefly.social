import type { CatalogCategory } from '#/catalog/types.js';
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
    ],
};
