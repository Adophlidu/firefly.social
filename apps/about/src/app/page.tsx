import { styled } from '#/styled-system/jsx/index.js';

import { Footer } from '#/components/Footer.js';
import { Section1 } from '#/components/HomePage/Section1.js';

export default function Home() {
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
            <Section1 />
            <Footer />
        </styled.main>
    );
}
