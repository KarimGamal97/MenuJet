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

export function useBodyScrollLock(isOpen: MaybeRefOrGetter<boolean>) {
  let isLockedByInstance = false;

  const syncLock = (open: boolean) => {
    if (open && !isLockedByInstance) {
      lockBodyScroll();
      isLockedByInstance = true;
    } else if (!open && isLockedByInstance) {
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
