import { useLayoutEffect, useRef } from 'react';

export function useStudioDialog() {
  const ref = useRef<HTMLDialogElement>(null);

  // When Pro hands off to the waitlist, close and unlock the first dialog
  // before the next one captures the page's scroll state and focus.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const body = document.body;
    const overflow = body.style.overflow;
    dialog.showModal();
    body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      body.style.overflow = overflow;
    };
  }, []);

  return ref;
}
