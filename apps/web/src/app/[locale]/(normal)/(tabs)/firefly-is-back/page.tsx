import { PageRoute } from '@dimensiondev/enums';

import { FireflyIsBackModal } from '#/components/FireflyIsBack/FireflyIsBackModal.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata(PageRoute.FireflyIsBack, {
        title: 'Firefly Services Fully Restored',
        description: 'Firefly is back now. View wallet address updates and full compensation details.',
    });
}

export default function FireflyIsBackPage() {
    return <FireflyIsBackModal />;
}
