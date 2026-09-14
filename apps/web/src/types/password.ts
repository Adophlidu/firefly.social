import type { PasswordStep, PasswordWorkflow } from '@dimensiondev/enums';
import type { ReactNode } from 'react';

export type StepDescriptions = Partial<Record<`${PasswordWorkflow}-${PasswordStep}`, ReactNode>>;
