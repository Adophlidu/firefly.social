import { telemetryEventNames } from '@dimensiondev/telemetry-dictionary';
import { expect, it } from 'vitest';

import { EventId } from '#/shared/telemetry.js';

it('keeps the EventId enum and the telemetry dictionary in sync', () => {
    expect([...telemetryEventNames('campaigns')].sort()).toEqual(Object.values(EventId).sort());
});
