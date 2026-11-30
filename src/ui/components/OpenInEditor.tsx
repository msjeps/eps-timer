import { useState, type ReactNode } from 'react';
import { MODE_LABELS } from '../../programs/labels';
import type { Program } from '../../programs/types';
import { editorHasUnsavedWork, openInEditor } from '../programs';
import { ConfirmModal } from './Modal';

/**
 * Ouvre un programme dans son éditeur ; si l'éditeur contient un réglage non
 * enregistré, demande d'abord confirmation (il serait remplacé).
 */
export function useOpenInEditor(): [(p: Program, linked: boolean) => void, ReactNode] {
  const [pending, setPending] = useState<{ p: Program; linked: boolean } | null>(null);
  const request = (p: Program, linked: boolean) => {
    if (editorHasUnsavedWork(p.mode)) setPending({ p, linked });
    else openInEditor(p, linked);
  };
  const modal = pending ? (
    <ConfirmModal
      title="Remplacer le réglage en cours ?"
      confirmLabel="Remplacer"
      danger
      onCancel={() => setPending(null)}
      onConfirm={() => {
        const { p, linked } = pending;
        setPending(null);
        openInEditor(p, linked);
      }}
    >
      <p>
        L’éditeur {MODE_LABELS[pending.p.mode]} contient un réglage qui n’est pas enregistré dans Mes programmes. Il sera remplacé par « {pending.p.name} ».
      </p>
    </ConfirmModal>
  ) : null;
  return [request, modal];
}
