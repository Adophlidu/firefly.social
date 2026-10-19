'use client';

import { createContext } from 'react';

import { EMPTY_SOCIAL_ENTITY_HOVER_INDEX, type SocialEntityHoverIndex } from '#/socialEntityHoverIndex.js';

export const SocialEntityHoverContext = createContext<SocialEntityHoverIndex>(EMPTY_SOCIAL_ENTITY_HOVER_INDEX);
