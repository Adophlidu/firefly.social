import { Image } from '#/esm/Image.js';
import { Link } from '#/esm/Link.js';

import { Box, Flex, styled } from '#/styled-system/jsx/index.js';

import { Container } from '#/components/Container.js';
import { CONTACT_LINKS, MASK_URL, PRODUCT_LINKS, SUPPORT_LINKS } from '#/constants/index.js';

const ContactLink = styled('a', {
    base: {
        fontFamily: 'mono',
        fontSize: '13px',
        color: 'textSubtle',
        textDecoration: 'none',
        whiteSpace: 'nowrap',
        transition: 'color 0.15s ease',
        _hover: { color: '#fff' },
    },
});

/** A titled column of links. Internal anchors (starting with # or /) stay in-page. */
function LinkColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
    return (
        <Box>
            <styled.div
                fontFamily="mono"
                fontSize="11px"
                letterSpacing="0.08em"
                color="textFaint"
                mb="14px"
                whiteSpace="nowrap"
            >
                {title}
            </styled.div>
            <Flex direction="column" align="flex-start" gap="10px">
                {links.map((link) => {
                    const isInternal = link.href.startsWith('#') || link.href.startsWith('/');
                    return (
                        <ContactLink
                            key={link.label}
                            href={link.href}
                            {...(isInternal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                        >
                            {link.label}
                        </ContactLink>
                    );
                })}
            </Flex>
        </Box>
    );
}

/**
 * Site footer shown below the hero (scroll past the marquee bar to reach it):
 * small logo, attribution + copyright, and the contact links in a column.
 */
export function Footer() {
    return (
        <styled.footer position="relative" zIndex="4" borderTop="1px solid rgba(255,255,255,0.08)" bg="bgBase">
            <Container py="clamp(48px, 8vh, 80px)">
                <Flex direction={{ base: 'column', md: 'row' }} justify="space-between" gap="clamp(32px, 5vw, 64px)">
                    {/* brand: logo, attribution, copyright */}
                    <Flex direction="column" align="flex-start" gap="16px" order={{ base: 2, md: 0 }}>
                        <Link href="/" aria-label="Firefly home">
                            <Image
                                src="/about/firefly-mark.svg"
                                alt="Firefly"
                                width={193}
                                height={61}
                                style={{ display: 'block', height: 28, width: 'auto' }}
                            />
                        </Link>
                        <styled.p fontFamily="mono" fontSize="12px" color="textFaint" m="0">
                            Powered by{' '}
                            <styled.a
                                href={MASK_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                color="textSubtle"
                                textDecoration="none"
                                transition="color 0.15s ease"
                                _hover={{ color: '#fff' }}
                            >
                                Mask Network
                            </styled.a>
                        </styled.p>
                        <styled.p fontFamily="mono" fontSize="12px" color="textFaint" m="0">
                            © 2026 Firefly. All rights reserved.
                        </styled.p>
                    </Flex>

                    {/* link columns: Product, then Contact + Support */}
                    <Flex flexWrap="nowrap" gap="clamp(48px, 6vw, 96px)" order={{ base: 1, md: 0 }}>
                        <LinkColumn title="GET STARTED" links={PRODUCT_LINKS} />
                        <LinkColumn title="CONTACT" links={CONTACT_LINKS} />
                        <LinkColumn title="SUPPORT" links={SUPPORT_LINKS} />
                    </Flex>
                </Flex>
            </Container>
        </styled.footer>
    );
}
