import { Image } from '#/esm/Image.js';
import { Link } from '#/esm/Link.js';
import { Box, Center, styled } from '#/styled-system/jsx/index.js';

import { AmbientBackground } from '#/components/AmbientBackground.js';
import { ClaimContent } from '#/components/ClaimPage/ClaimContent.js';
import { Container } from '#/components/Container.js';
import { Footer } from '#/components/Footer.js';

export default function ClaimPage() {
    return (
        <styled.main
            position="relative"
            w="100%"
            minH="100dvh"
            overflow="hidden"
            fontFamily="body"
            color="textMain"
            style={{
                background: 'radial-gradient(120% 90% at 78% 12%, #1a0d33 0%, #0c0718 42%, #08050f 100%)',
            }}
        >
            {/* hero — fills the viewport (matches the home page's 100dvh / 880px floor)
                so the footer only appears after scrolling */}
            <Box
                position="relative"
                display="flex"
                flexDirection="column"
                w="100%"
                h="100dvh"
                minH={{ base: '880px' }}
                overflow="hidden"
            >
                <AmbientBackground />

                {/* claim header: logo home-link */}
                <styled.header position="relative" zIndex="5" py="26px">
                    <Container display="flex" alignItems="center">
                        <Link href="/" aria-label="Firefly home" style={{ display: 'inline-flex' }}>
                            <styled.div display={{ base: 'block', md: 'none' }}>
                                <Image
                                    src="/about/firefly.svg"
                                    alt="Firefly"
                                    width={40}
                                    height={40}
                                    style={{ display: 'block' }}
                                />
                            </styled.div>
                            <styled.div display={{ base: 'none', md: 'block' }}>
                                <Image
                                    src="/about/firefly-mark.svg"
                                    alt="Firefly"
                                    width={193}
                                    height={61}
                                    style={{ display: 'block', height: 40, width: 'auto' }}
                                />
                            </styled.div>
                        </Link>
                    </Container>
                </styled.header>

                {/* claim body — fills the remaining hero height */}
                <Center position="relative" zIndex="4" flex="1" w="100%" px="clamp(24px, 5vw, 72px)" py="40px">
                    <ClaimContent />
                </Center>
            </Box>

            <Box position="relative" zIndex="4">
                <Footer />
            </Box>
        </styled.main>
    );
}
