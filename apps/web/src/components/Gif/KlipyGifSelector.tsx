import SearchIcon from '@dimensiondev/assets/search.svg';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { Loading } from '@dimensiondev/ui/Loading';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, Suspense, useCallback, useState } from 'react';

import { GifCategory, GifCategoryPills, resolveGifCategorySearchTerm } from '#/components/Gif/GifCategoryPills.js';
import { KlipyGifList } from '#/components/Gif/KlipyGifList.js';
import { RecentGifList } from '#/components/Gif/RecentGifList.js';
import { SearchInput } from '#/components/Search/SearchInput.js';
import { useRecentGifsStore } from '#/store/useRecentGifsStore.js';
import type { PickedGif } from '#/types/gif.js';

interface KlipyGifSelectorProps {
    onSelected: (gif: PickedGif) => void;
}

export const KlipyGifSelector = memo<KlipyGifSelectorProps>(function KlipyGifSelector({ onSelected }) {
    const isMedium = useIsMedium('max');
    const [inputText, setInputText] = useState('');
    const [activeCategory, setActiveCategory] = useState(GifCategory.Trending);
    const debouncedKeyword = useDebouncedValue(inputText, 300);
    const { recentGifs, addRecentGif } = useRecentGifsStore();

    const isSearching = !!inputText;
    // A typed query wins over the active pill; clearing it falls back to the category.
    const keyword = isSearching ? debouncedKeyword : resolveGifCategorySearchTerm(activeCategory);
    const isRecentsActive = !isSearching && activeCategory === GifCategory.Recents;

    const handleSelected = useCallback(
        (gif: PickedGif) => {
            addRecentGif(gif);
            onSelected(gif);
        },
        [addRecentGif, onSelected],
    );

    const handleSelectCategory = useCallback((category: GifCategory) => {
        // Drop the query too, otherwise the picked pill would have no visible effect.
        setInputText('');
        setActiveCategory(category);
    }, []);

    return (
        <>
            <div className="relative mx-3 flex grow items-center rounded-xl bg-lightBg pl-3 text-main">
                <SearchIcon width={18} height={18} className="shrink-0 text-primaryMain" />
                <div className="w-full flex-1">
                    <SearchInput
                        value={inputText}
                        onChange={(ev) => setInputText(ev.currentTarget.value)}
                        onClear={() => setInputText('')}
                    />
                </div>
            </div>
            <div
                className={classNames('no-scrollbar overflow-y-auto px-3', {
                    'h-[calc(620px-56px-36px-56px)]': !isMedium,
                    'h-[calc(100vh-56px-36px-56px)]': isMedium,
                })}
            >
                {isRecentsActive ? (
                    <RecentGifList gifs={recentGifs} onSelected={handleSelected} />
                ) : (
                    <Suspense
                        fallback={
                            <div className="flex h-full items-center justify-center">
                                <Loading />
                            </div>
                        }
                    >
                        <KlipyGifList keyword={keyword} onSelected={handleSelected} />
                    </Suspense>
                )}
            </div>
            <GifCategoryPills
                activeCategory={activeCategory}
                isSearching={isSearching}
                hasRecents={!!recentGifs.length}
                onSelect={handleSelectCategory}
            />
        </>
    );
});
