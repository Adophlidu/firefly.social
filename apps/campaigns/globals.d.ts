declare module '*.css';

declare module '*.ttf' {
    const content: string;
    export default content;
}

declare module '*.svg' {
    import type { FC, SVGProps } from 'react';

    const content: FC<SVGProps<SVGElement>>;
    export default content;
}

declare module '*.svg?url' {
    const content: string;
    export default content;
}

declare module '*.jpg' {
    import type { StaticImageData } from 'next/image.js';

    const content: StaticImageData;
    export default content;
}

declare module '*.png' {
    import type { StaticImageData } from 'next/image.js';

    const content: StaticImageData;
    export default content;
}

declare module '*.webp' {
    import type { StaticImageData } from 'next/image.js';

    const content: StaticImageData;
    export default content;
}
