import { HotpotModal } from '#/components/Hotpot/HotpotModal.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/firefly-hotpot');
}

export default function FireflyHotpotPage() {
    return <HotpotModal />;
}
