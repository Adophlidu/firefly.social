import type { CatalogGroup } from '#/catalog/types.js';
import { CredentialFormDialogDemo } from '#/components/catalog/product/chat/CredentialFormDialogDemo.js';

export const modelsGroup: CatalogGroup = {
    slug: 'models',
    label: 'Models',
    entries: [
        {
            slug: 'okx',
            title: 'OKX',
            referenceOnly: true,
            description:
                'apps/chat CredentialFormDialog — OKX API-key form on the shared @dimensiondev/ui Modal. The panel uses bg-lightBottom / dark:bg-darkBottom so the surface is opaque, with no dim overlay. Click Open for the live dialog; the inline card is the same chrome without the portal.',
            examples: [
                {
                    render: <CredentialFormDialogDemo />,
                    usage: `import { Modal } from '@dimensiondev/ui/Modal';

<Modal
  open={provider !== null}
  onClose={onClose}
  className="w-[calc(100%-40px)] text-left md:w-[420px]"
  title={info.label}
  enableClose
  enableBackdrop={false}
>
  <form className="flex flex-col gap-4 text-left">
    <p className="text-xs text-second">
      Only you can use these keys. They are never shown again after they are saved.
    </p>
    {/* Key / Secret / Passphrase */}
  </form>
</Modal>`,
                },
            ],
        },
    ],
};
