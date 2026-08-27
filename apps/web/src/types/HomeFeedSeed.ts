export type HomeFeedSeedStatus = 'complete' | 'partial';

export interface HomeFeedSeed<T> {
    data: T;
    status: HomeFeedSeedStatus;
}
