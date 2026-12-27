import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";

/** State and handlers of a drawer. */
interface DrawerState {
  /** The drawer is shown. */
  isOpen: boolean;
  /** Shows it. */
  open: () => void;
  /** Hides it and gives the focus back to its button. */
  close: () => void;
  /** Closes it on Escape. */
  onKeyDown: (event: KeyboardEvent) => void;
  /** The button that opens it. */
  buttonRef: RefObject<HTMLButtonElement | null>;
  /** The drawer, which gets the focus. A field would bring up the keyboard of the tablet. */
  drawerRef: RefObject<HTMLElement | null>;
}

/** Opens and closes a drawer, and moves the focus along. */
export function useDrawer(): DrawerState {
  const [isOpen, setIsOpen] = useState(false);
  const wasOpen = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const close = () => setIsOpen(false);

  useEffect(() => {
    if (isOpen) drawerRef.current?.focus();
    else if (wasOpen.current) buttonRef.current?.focus();

    wasOpen.current = isOpen;
  }, [isOpen]);

  return {
    isOpen,
    open: () => setIsOpen(true),
    close,
    onKeyDown: (event) => event.key === "Escape" && close(),
    buttonRef,
    drawerRef,
  };
}
