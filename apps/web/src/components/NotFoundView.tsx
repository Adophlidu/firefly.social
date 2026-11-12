import { PageRoute } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';

import { DefaultRightSidebar } from '#/components/DefaultRightSidebar.js';
import { Link } from '#/components/Link.js';
import { NotFoundHeader } from '#/components/NotFoundHeader.js';
import { Image } from '#/esm/Image.js';

export function NotFoundView() {
    return (
        <>
            <main className="flex min-h-screen w-full flex-[1_1_100%] flex-col md:border-r md:border-line min-[1024px]:max-lg:max-w-[calc(100%-288px)] lg:w-[599px] lg:max-w-[calc(100%-384px)]">
                <NotFoundHeader />
                <div className="flex grow flex-col items-center justify-center">
                    <Image src="/image/radar.png" width={160} height={128} alt="Page not found" />
                    <div className="mt-11 text-sm font-bold">
                        <Trans>The page could not be found.</Trans>
                    </div>
                    <Link className="text-link underline md:hidden" href={PageRoute.Home}>
                        <Trans>Back to home</Trans>
                    </Link>
                </div>
            </main>
            <DefaultRightSidebar />
        </>
    );
}
