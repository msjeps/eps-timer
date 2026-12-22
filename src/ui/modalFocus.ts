/**
 * Clavier dans les fenêtres : Tab reste dans la fenêtre du dessus, et le focus
 * revient à l'endroit d'origine quand elle se ferme. Un seul branchement pour
 * toutes les fenêtres (classe « modale »).
 */
const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function topModal(): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>('.modale');
  return all[all.length - 1] ?? null;
}

export function installModalFocus(): () => void {
  let outside: HTMLElement | null = null;
  const onFocus = (e: FocusEvent) => {
    const t = e.target as HTMLElement;
    if (!t.closest('.modale')) outside = t;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const modal = topModal();
    if (!modal) return;
    const items = Array.from(modal.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const current = document.activeElement;
    if (!modal.contains(current) || (e.shiftKey ? current === first : current === last)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  };
  let open = false;
  const watch = new MutationObserver(() => {
    const now = topModal() !== null;
    if (open && !now && outside && document.contains(outside)) outside.focus();
    open = now;
  });
  watch.observe(document.body, { childList: true, subtree: true });
  document.addEventListener('focusin', onFocus);
  document.addEventListener('keydown', onKey);
  return () => {
    watch.disconnect();
    document.removeEventListener('focusin', onFocus);
    document.removeEventListener('keydown', onKey);
  };
}
