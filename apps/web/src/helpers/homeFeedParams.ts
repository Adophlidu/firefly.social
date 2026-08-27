import { SOCIAL_DISCOVER_SOURCE } from '@dimensiondev/constants/computed';
import { ActivitiesPlatform, type SocialDiscoverSource, Source, SourceInURL } from '@dimensiondev/enums';

export interface HomeFeedParamOption<T extends string> {
    param: string;
    value: T;
}

export interface ParsedHomeFeedParam<T extends string> {
    canonicalParams: string[];
    isCanonical: boolean;
    selectedValues: T[];
    values: T[];
}

const HOME_POST_SOURCE_OPTIONS: ReadonlyArray<HomeFeedParamOption<SocialDiscoverSource>> = [
    { param: SourceInURL.Farcaster, value: Source.Farcaster },
    { param: SourceInURL.Lens, value: Source.Lens },
    { param: SourceInURL.Bsky, value: Source.Bsky },
];

const HOME_FOLLOWING_POST_SOURCE_OPTIONS: ReadonlyArray<HomeFeedParamOption<SocialDiscoverSource>> = [
    ...HOME_POST_SOURCE_OPTIONS,
    { param: SourceInURL.Twitter, value: Source.Twitter },
];

function toParamList(value: string | string[] | undefined): string[] {
    if (Array.isArray(value)) return value;
    return value === undefined ? [] : [value];
}

export function parseHomeFeedParam<T extends string>(
    value: string | string[] | undefined,
    options: ReadonlyArray<HomeFeedParamOption<T>>,
    { collapseFullSelection = true }: { collapseFullSelection?: boolean } = {},
): ParsedHomeFeedParam<T> {
    const rawParams = toParamList(value);
    const rawParamSet = new Set(rawParams);
    const selectedOptions = options.filter((option) => rawParamSet.has(option.param));
    const hasExplicitSelection = selectedOptions.length > 0;
    const shouldCollapseSelection = collapseFullSelection && selectedOptions.length === options.length;
    const canonicalParams = hasExplicitSelection && !shouldCollapseSelection ? selectedOptions.map((x) => x.param) : [];

    return {
        canonicalParams,
        isCanonical:
            rawParams.length === canonicalParams.length &&
            rawParams.every((param, index) => param === canonicalParams[index]),
        selectedValues: canonicalParams.length ? selectedOptions.map((option) => option.value) : [],
        values:
            hasExplicitSelection && !shouldCollapseSelection
                ? selectedOptions.map((option) => option.value)
                : options.map((option) => option.value),
    };
}

export function setHomeFeedParam<T extends string>(
    searchParams: URLSearchParams,
    key: string,
    values: readonly T[],
    options: ReadonlyArray<HomeFeedParamOption<T>>,
    { collapseFullSelection = true }: { collapseFullSelection?: boolean } = {},
): URLSearchParams {
    const nextSearchParams = new URLSearchParams(searchParams);
    const selectedValueSet = new Set(values);
    const selectedOptions = options.filter((option) => selectedValueSet.has(option.value));

    nextSearchParams.delete(key);
    if (selectedOptions.length > 0 && (!collapseFullSelection || selectedOptions.length < options.length)) {
        for (const option of selectedOptions) {
            nextSearchParams.append(key, option.param);
        }
    }

    return nextSearchParams;
}

export function parseHomePostSources(value: string | string[] | undefined) {
    return parseHomeFeedParam(value, HOME_POST_SOURCE_OPTIONS);
}

export function setHomePostSources(searchParams: URLSearchParams, sources: SocialDiscoverSource[]) {
    return setHomeFeedParam(searchParams, 'source', sources, HOME_POST_SOURCE_OPTIONS);
}

export function normalizeHomePostSourceSearchParams(searchParams: URLSearchParams) {
    const parsed = parseHomePostSources(searchParams.getAll('source'));
    return {
        ...parsed,
        searchParams: setHomePostSources(searchParams, parsed.selectedValues),
    };
}

export function parseHomeFollowingPostSources(value: string | string[] | undefined) {
    return parseHomeFeedParam(value, HOME_FOLLOWING_POST_SOURCE_OPTIONS);
}

export function setHomeFollowingPostSources(searchParams: URLSearchParams, sources: SocialDiscoverSource[]) {
    return setHomeFeedParam(searchParams, 'source', sources, HOME_FOLLOWING_POST_SOURCE_OPTIONS);
}

export function normalizeHomeFollowingPostSourceSearchParams(
    searchParams: URLSearchParams,
    availableSources: readonly SocialDiscoverSource[] = HOME_FOLLOWING_POST_SOURCES,
) {
    const parsed = parseHomeFollowingPostSources(searchParams.getAll('source'));
    const availableSourceSet = new Set(availableSources);
    const selectedValues = parsed.selectedValues.filter((source) => availableSourceSet.has(source));
    const canonicalSelectedValues =
        selectedValues.length > 0 && selectedValues.length === availableSources.length ? [] : selectedValues;
    const canonicalSearchParams = setHomeFollowingPostSources(searchParams, canonicalSelectedValues);

    return {
        ...parsed,
        isCanonical: searchParams.toString() === canonicalSearchParams.toString(),
        searchParams: canonicalSearchParams,
        selectedValues: canonicalSelectedValues,
        values: canonicalSelectedValues.length ? canonicalSelectedValues : [...availableSources],
    };
}

export const HOME_FOLLOWING_POST_SOURCES = HOME_FOLLOWING_POST_SOURCE_OPTIONS.map(({ value }) => value);
export const HOME_POST_SOURCES = SOCIAL_DISCOVER_SOURCE;

const HOME_ACTIVITY_PLATFORM_OPTIONS: ReadonlyArray<HomeFeedParamOption<ActivitiesPlatform>> = [
    { param: ActivitiesPlatform.Snapshot, value: ActivitiesPlatform.Snapshot },
    { param: ActivitiesPlatform.Paragraph, value: ActivitiesPlatform.Paragraph },
    { param: ActivitiesPlatform.Matters, value: ActivitiesPlatform.Matters },
];

export function getHomeActivityPlatforms(hasMatters: boolean): ActivitiesPlatform[] {
    return HOME_ACTIVITY_PLATFORM_OPTIONS.filter(({ value }) => hasMatters || value !== ActivitiesPlatform.Matters).map(
        ({ value }) => value,
    );
}

function getHomeActivityPlatformOptions(
    availablePlatforms: readonly ActivitiesPlatform[],
): ReadonlyArray<HomeFeedParamOption<ActivitiesPlatform>> {
    const availablePlatformSet = new Set(availablePlatforms);
    return HOME_ACTIVITY_PLATFORM_OPTIONS.filter(({ value }) => availablePlatformSet.has(value));
}

export function parseHomeActivityPlatforms(
    value: string | string[] | undefined,
    availablePlatforms: readonly ActivitiesPlatform[],
) {
    return parseHomeFeedParam(value, getHomeActivityPlatformOptions(availablePlatforms), {
        collapseFullSelection: false,
    });
}

export function setHomeActivityPlatforms(
    searchParams: URLSearchParams,
    platforms: readonly ActivitiesPlatform[],
    availablePlatforms: readonly ActivitiesPlatform[],
) {
    return setHomeFeedParam(searchParams, 'platform', platforms, getHomeActivityPlatformOptions(availablePlatforms), {
        collapseFullSelection: false,
    });
}

export function normalizeHomeActivityPlatformSearchParams(
    searchParams: URLSearchParams,
    availablePlatforms: readonly ActivitiesPlatform[],
) {
    const parsed = parseHomeActivityPlatforms(searchParams.getAll('platform'), availablePlatforms);
    return {
        ...parsed,
        searchParams: setHomeActivityPlatforms(searchParams, parsed.selectedValues, availablePlatforms),
    };
}
