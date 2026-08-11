import MattersIcon from '@dimensiondev/assets/matters.svg';
import ParagraphIcon from '@dimensiondev/assets/paragraph.svg';
import { ArticlePlatform } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import type { FunctionComponent, SVGAttributes } from 'react';

import { LimoIcon } from '#/components/LimoIcon.js';

export const resolveArticlePlatformIcon = createLookupTableResolver<
    ArticlePlatform,
    FunctionComponent<SVGAttributes<SVGElement>> | null
>(
    {
        [ArticlePlatform.Mirror]: ParagraphIcon,
        [ArticlePlatform.Paragraph]: ParagraphIcon,
        [ArticlePlatform.Limo]: LimoIcon,
        [ArticlePlatform.Matters]: MattersIcon,
    },
    null,
);
