import { useEffect, useRef } from 'react';

type BackHandlerEntry = {
  id: number;
  handler: () => boolean | void;
};

let nextHandlerId = 1;
const backHandlerStack: BackHandlerEntry[] = [];

/**
 * Registers a LIFO back handler.
 * When Android Back is pressed, the most recently opened modal/sheet handler runs first.
 */
export function useAndroidBackHandler(active: boolean, onBack: () => boolean | void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    const id = nextHandlerId++;
    backHandlerStack.push({
      id,
      handler: () => onBackRef.current(),
    });
    return () => {
      const idx = backHandlerStack.findIndex((entry) => entry.id === id);
      if (idx !== -1) {
        backHandlerStack.splice(idx, 1);
      }
    };
  }, [active]);
}

/**
 * Invokes the topmost registered back handler, if any.
 * Returns true if a handler consumed the back event.
 */
export function dispatchTopAndroidBackHandler(): boolean {
  for (let i = backHandlerStack.length - 1; i >= 0; i--) {
    const entry = backHandlerStack[i];
    if (!entry) continue;
    const consumed = entry.handler();
    if (consumed !== false) {
      return true;
    }
  }
  return false;
}
