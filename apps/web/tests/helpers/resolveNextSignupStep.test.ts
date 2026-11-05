import { SignupStep } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    hasEmailConnection,
    hasSocialConnection,
    needsProfile,
    resolveNextSignupStep,
    resolveSignupLanding,
    SIGNUP_OPTIONAL_STEP_ORDER,
} from '#/helpers/resolveNextSignupStep.js';
import type {
    AllConnections,
    FireflyConnection,
    LensConnection,
    TwitterConnection,
} from '#/providers/types/Firefly.js';

type GoogleConnection = AllConnections['google']['connected'][number];
type EmailConnection = AllConnections['email']['connected'][number];

function createAccount(overrides: Partial<FireflyConnection> = {}): FireflyConnection {
    return {
        account_id: { high: 0, low: 0 },
        id: '12345',
        name: 'firefly',
        platform: 'firefly',
        connected: true,
        uid: '12345',
        displayName: 'alice',
        avatar: 'https://example.com/alice.png',
        ...overrides,
    };
}

function createConnections(overrides: Partial<AllConnections> = {}): AllConnections {
    const empty = { connected: [], unconnected: [] };
    return {
        account: [createAccount()],
        farcaster: { ...empty },
        lens: { ...empty },
        bsky: { ...empty },
        wallet: {
            connected: [],
            unconnected: [],
            connectedEVM: [],
            connectedSolana: [],
            unconnectedSolana: [],
            unconnectedEVM: [],
        },
        google: { ...empty },
        telegram: { ...empty },
        apple: { ...empty },
        email: { ...empty },
        twitter: { ...empty },
        ...overrides,
    };
}

const google = { id: 'g', name: 'alice', platform: 'google', connected: true, email: 'a@b.c' } as GoogleConnection;
const email = { id: 'e', name: 'alice', platform: 'email', connected: true, email: 'a@b.c' } as EmailConnection;
const twitter = { id: 't', name: 'alice', handle: 'alice', platform: 'twitter' } as TwitterConnection;
const lens = {
    id: '0xabc',
    ownedBy: '0xowner',
    nameSpace: 'lens',
    localName: 'alice',
    fullHandle: 'lens/alice',
} as LensConnection;

const fresh = { isNew: false, shown: [] };

describe('resolveNextSignupStep', () => {
    test('a new user who registered with Google skips the email step', () => {
        const connections = createConnections({
            account: [createAccount({ displayName: undefined, avatar: undefined })],
            google: { connected: [google], unconnected: [] },
        });

        expect(resolveNextSignupStep(connections, { isNew: true, shown: [] })).toBe(SignupStep.ConnectAccounts);
        expect(resolveNextSignupStep(connections, { isNew: true, shown: [SignupStep.ConnectAccounts] })).toBe(
            SignupStep.CreateAccountForm,
        );
        expect(
            resolveNextSignupStep(connections, {
                isNew: true,
                shown: [SignupStep.ConnectAccounts, SignupStep.CreateAccountForm],
            }),
        ).toBe(SignupStep.Success);
    });

    test('a new user who registered with X walks email -> social -> profile', () => {
        const connections = createConnections({
            account: [createAccount({ displayName: undefined, avatar: undefined })],
            twitter: { connected: [twitter], unconnected: [] },
        });
        const shown: SignupStep[] = [];

        const first = resolveNextSignupStep(connections, { isNew: true, shown });
        shown.push(first);
        const second = resolveNextSignupStep(connections, { isNew: true, shown });
        shown.push(second);
        const third = resolveNextSignupStep(connections, { isNew: true, shown });

        expect([first, second, third]).toEqual([
            SignupStep.AddEmail,
            SignupStep.ConnectAccounts,
            SignupStep.CreateAccountForm,
        ]);
    });

    test('an existing user with email, a social account and a profile goes straight to Success', () => {
        const connections = createConnections({
            email: { connected: [email], unconnected: [] },
            lens: { connected: [{ address: '0xowner', lens: [lens] }], unconnected: [] },
        });

        expect(resolveNextSignupStep(connections, fresh)).toBe(SignupStep.Success);
        expect(resolveSignupLanding(fresh)).toBe('redirect');
    });

    test('an existing user with no social account only sees the connect step', () => {
        const connections = createConnections({ google: { connected: [google], unconnected: [] } });

        expect(resolveNextSignupStep(connections, fresh)).toBe(SignupStep.ConnectAccounts);
        expect(resolveNextSignupStep(connections, { isNew: false, shown: [SignupStep.ConnectAccounts] })).toBe(
            SignupStep.Success,
        );
        expect(resolveSignupLanding({ isNew: false, shown: [SignupStep.ConnectAccounts] })).toBe('welcome_back');
    });

    test('an Apple-only account is still asked for an email', () => {
        const connections = createConnections({
            apple: { connected: [{ ...google, platform: 'apple' }], unconnected: [] },
            twitter: { connected: [twitter], unconnected: [] },
        });

        expect(hasEmailConnection(connections)).toBe(false);
        expect(resolveNextSignupStep(connections, fresh)).toBe(SignupStep.AddEmail);
    });

    test('a step that was already shown is never repeated', () => {
        const connections = createConnections({
            account: [createAccount({ avatar: undefined })],
        });

        expect(
            resolveNextSignupStep(connections, {
                isNew: false,
                shown: [SignupStep.AddEmail, SignupStep.ConnectAccounts, SignupStep.CreateAccountForm],
            }),
        ).toBe(SignupStep.Success);
    });

    test('the optional step order is a single swappable constant', () => {
        const connections = createConnections({ account: [createAccount({ displayName: undefined })] });
        const reversed = [...SIGNUP_OPTIONAL_STEP_ORDER].reverse();

        expect(SIGNUP_OPTIONAL_STEP_ORDER).toEqual([SignupStep.AddEmail, SignupStep.ConnectAccounts]);
        expect(resolveNextSignupStep(connections, fresh)).toBe(SignupStep.AddEmail);
        expect(resolveNextSignupStep(connections, fresh, reversed)).toBe(SignupStep.ConnectAccounts);
    });

    test('helpers read the connection groups', () => {
        expect(hasSocialConnection(createConnections())).toBe(false);
        expect(hasSocialConnection(createConnections({ twitter: { connected: [twitter], unconnected: [] } }))).toBe(
            true,
        );
        expect(needsProfile(createConnections())).toBe(false);
        expect(needsProfile(createConnections({ account: [createAccount({ displayName: undefined })] }))).toBe(true);
        expect(needsProfile(createConnections({ account: [] }))).toBe(true);
    });
});

describe('resolveNextSignupStep with checks seen in an earlier flow', () => {
    // a returning X user without an email connection
    const noEmail = createConnections({ twitter: { connected: [twitter], unconnected: [] } });

    test('a returning account skips a check it was already shown', () => {
        expect(resolveNextSignupStep(noEmail, { isNew: false, shown: [] })).toBe(SignupStep.AddEmail);
        expect(resolveNextSignupStep(noEmail, { isNew: false, shown: [], seen: [SignupStep.AddEmail] })).toBe(
            SignupStep.Success,
        );
    });

    test('a new account is still shown the check', () => {
        expect(resolveNextSignupStep(noEmail, { isNew: true, shown: [], seen: [SignupStep.AddEmail] })).toBe(
            SignupStep.AddEmail,
        );
    });
});
