import { toValue, type MaybeRefOrGetter } from "vue";

let lockCount = 0;
let savedScrollY = 0;
let savedHtmlOverflow = "";
let savedBodyOverflow = "";
let savedBodyPosition = "";
let savedBodyTop = "";
let savedBodyLeft = "";
let savedBodyRight = "";
let savedBodyWidth = "";
let savedBodyPaddingRight = "";

const escapeStack: Array<() => void> = [];
let keydownBound = false;

function handleGlobalKeydown(e: KeyboardEvent) {
  if (e.key !== "Escape" || escapeStack.length === 0) return;
  const topHandler = escapeStack[escapeStack.length - 1];
  if (topHandler) {
    e.preventDefault();
    topHandler();
  }
}

function registerEscapeHandler(handler: () => void) {
  if (typeof window === "undefined") return;
  escapeStack.push(handler);
  if (!keydownBound) {
    window.addEventListener("keydown", handleGlobalKeydown);
    keydownBound = true;
  }
}

function unregisterEscapeHandler(handler: () => void) {
  if (typeof window === "undefined") return;
  const idx = escapeStack.lastIndexOf(handler);
  if (idx !== -1) {
    escapeStack.splice(idx, 1);
  }
  if (escapeStack.length === 0 && keydownBound) {
    window.removeEventListener("keydown", handleGlobalKeydown);
    keydownBound = false;
  }
}

function lockBodyScroll() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (lockCount === 0) {
    const html = document.documentElement;
    const body = document.body;

    savedScrollY = window.scrollY || window.pageYOffset || 0;
    savedHtmlOverflow = html.style.overflow;
    savedBodyOverflow = body.style.overflow;
    savedBodyPosition = body.style.position;
    savedBodyTop = body.style.top;
    savedBodyLeft = body.style.left;
    savedBodyRight = body.style.right;
    savedBodyWidth = body.style.width;
    savedBodyPaddingRight = body.style.paddingRight;

    const scrollbarWidth = window.innerWidth - html.clientWidth;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${savedScrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";

    if (scrollbarWidth > 0) {
      const computedPad = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${computedPad + scrollbarWidth}px`;
    }
  }
  lockCount += 1;
}

function unlockBodyScroll() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (lockCount <= 0) return;

  lockCount -= 1;
  if (lockCount === 0) {
    const html = document.documentElement;
    const body = document.body;

    html.style.overflow = savedHtmlOverflow;
    body.style.overflow = savedBodyOverflow;
    body.style.position = savedBodyPosition;
    body.style.top = savedBodyTop;
    body.style.left = savedBodyLeft;
    body.style.right = savedBodyRight;
    body.style.width = savedBodyWidth;
    body.style.paddingRight = savedBodyPaddingRight;

    window.scrollTo({
      top: savedScrollY,
      behavior: "instant" as ScrollBehavior,
    });
  }
}

export function useBodyScrollLock(
  isOpen: MaybeRefOrGetter<boolean>,
  onEscape?: () => void,
) {
  let isLockedByInstance = false;
  const escapeEntry = onEscape ? () => onEscape() : null;

  const syncLock = (open: boolean) => {
    if (open && !isLockedByInstance) {
      lockBodyScroll();
      if (escapeEntry) registerEscapeHandler(escapeEntry);
      isLockedByInstance = true;
    } else if (!open && isLockedByInstance) {
      if (escapeEntry) unregisterEscapeHandler(escapeEntry);
      unlockBodyScroll();
      isLockedByInstance = false;
    }
  };

  if (import.meta.client) {
    watch(
      () => Boolean(toValue(isOpen)),
      (open) => {
        syncLock(open);
      },
      { immediate: true },
    );
  }

  onBeforeUnmount(() => {
    syncLock(false);
  });
}
