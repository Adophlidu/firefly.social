import { Image } from '#/esm/Image.js';

import { Flex, styled } from '#/styled-system/jsx/index.js';

import { Container } from '#/components/Container.js';

const launchAppStyle = {
    background: 'linear-gradient(100deg,#e84bd6,#7c6bff)',
    boxShadow: '0 6px 22px rgba(124,107,255,0.4)',
} as const;

export function NavigationBar() {
    return (
        <styled.nav position="relative" zIndex="5" py="26px">
            <Container display="flex" alignItems="center" justifyContent="space-between">
                <Flex align="center" gap="13px">
                    <Image
                        src="/about/firefly-mark.svg"
                        alt="Firefly"
                        width={193}
                        height={61}
                        style={{ display: 'block', height: 40, width: 'auto' }}
                    />
                </Flex>

                <Flex align="center" gap="clamp(18px, 3vw, 40px)">
                    <styled.a
                        href="https://firefly.social"
                        display="inline-flex"
                        alignItems="center"
                        gap="8px"
                        fontSize="13px"
                        fontWeight="600"
                        color="#fff"
                        textDecoration="none"
                        py={{ base: '8px', sm: '10px' }}
                        px={{ base: '16px', sm: '20px' }}
                        rounded="999px"
                        transition="transform 0.15s ease"
                        _hover={{ transform: 'translateY(-2px)' }}
                        style={launchAppStyle}
                        flexShrink="0"
                    >
                        Launch App
                    </styled.a>
                </Flex>
            </Container>
        </styled.nav>
    );
}
