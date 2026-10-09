import { Image } from '#/esm/Image.js';
import { styled, VStack } from '#/styled-system/jsx/index.js';

import { FIREFLY_APP_URL } from '#/constants/index.js';

import { GradientLink } from '#/components/ClaimPage/ui.js';

const PASS_ANIMATION = '/about/firefly-pass-animation.gif';

/** The Firefly Pass mint has ended; the app is open to everyone. */
export function ClaimContent() {
    return (
        <VStack gap="44px" w="100%" maxW="720px" textAlign="center">
            <styled.div
                position="relative"
                w={{ base: '180px', md: '210px' }}
                h={{ base: '180px', md: '210px' }}
                rounded="32px"
                overflow="hidden"
            >
                <Image
                    src={PASS_ANIMATION}
                    alt="Firefly Pass"
                    width={210}
                    height={210}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    unoptimized
                />
            </styled.div>
            <styled.h1
                fontWeight="300"
                fontSize={{ base: 'clamp(32px, 9vw, 40px)', md: '52px' }}
                lineHeight={{ base: '1.2', md: '1.05' }}
                letterSpacing="-0.02em"
                maxW="690px"
                m="0"
            >
                The Firefly App is now open to{' '}
                <styled.span
                    style={{
                        background: 'linear-gradient(100deg,#f06ce0,#8b7bff)',
                        WebkitBackgroundClip: 'text',
                        backgroundClip: 'text',
                        color: 'transparent',
                    }}
                >
                    everyone
                </styled.span>
            </styled.h1>
            <styled.p fontSize={{ base: '17px', md: '20px' }} lineHeight="1.5" color="textMuted" maxW="560px" m="0">
                There&apos;s no need to claim a Firefly Pass anymore. Download the app or open it on the web to get
                started.
            </styled.p>
            <GradientLink href={FIREFLY_APP_URL} target="_blank" rel="noreferrer">
                Launch App
            </GradientLink>
        </VStack>
    );
}
