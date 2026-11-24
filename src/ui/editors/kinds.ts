import { DEFAULT_LABELS, DEFAULT_PHASE_COLORS } from '../../programs/builder';
import type { SequenceKind, StepKind } from '../../programs/types';

const opt = <K extends SequenceKind | StepKind>(k: K) => ({ value: k, label: DEFAULT_LABELS[k], color: DEFAULT_PHASE_COLORS[k] });

export const SEQUENCE_KINDS = (['work', 'recover', 'rest', 'transition'] as const).map(opt);
export const STEP_KINDS = (['work', 'recover', 'rest', 'transition', 'station'] as const).map(opt);
