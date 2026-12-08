import { toValue, type MaybeRefOrGetter, type Ref } from "vue";

export interface InteractiveMarqueeOptions {
  speedPxPerSec?: number;
  enabled?: MaybeRefOrGetter<boolean>;
}

export function useInteractiveMarquee(
  containerRef: Ref<HTMLElement | null>,
  options: InteractiveMarqueeOptions = {},
) {
  const speedPxPerSec = options.speedPxPerSec ?? 32;
  const isEnabled = () => (options.enabled === undefined ? true : Boolean(toValue(options.enabled)));

  const isDragging = ref(false);

  let rafId: number | null = null;
  let lastTimestamp = 0;
  let subPixelCarry = 0;

  let isHovered = false;
  let isFocused = false;
  let isTouching = false;
  let isPointerDragging = false;
  let isWheelActive = false;

  let pointerStartX = 0;
  let pointerStartScrollLeft = 0;
  let hasDragged = false;
  let suppressClick = false;

  let touchResumeTimer: ReturnType<typeof setTimeout> | null = null;
  let wheelResumeTimer: ReturnType<typeof setTimeout> | null = null;
  let suppressClickTimer: ReturnType<typeof setTimeout> | null = null;

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canAutoScroll = () =>
    isEnabled() &&
    !prefersReducedMotion() &&
    !isHovered &&
    !isFocused &&
    !isTouching &&
    !isPointerDragging &&
    !isWheelActive;

  const normalizeLoop = (el: HTMLElement): number => {
    const halfWidth = el.scrollWidth / 2;
    if (halfWidth <= 1 || el.scrollWidth <= el.clientWidth + 2) return 0;
    if (el.scrollLeft >= halfWidth) {
      el.scrollLeft -= halfWidth;
      return -halfWidth;
    }
    if (el.scrollLeft <= 1) {
      el.scrollLeft += halfWidth;
      return halfWidth;
    }
    return 0;
  };

  const initScrollPosition = () => {
    const el = containerRef.value;
    if (!el || !isEnabled()) return;
    const halfWidth = el.scrollWidth / 2;
    if (halfWidth > 1 && el.scrollWidth > el.clientWidth + 2 && el.scrollLeft <= 1) {
      el.scrollLeft = 2;
    }
  };

  const tick = (now: number) => {
    if (!lastTimestamp) lastTimestamp = now;
    const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    const el = containerRef.value;
    if (el && canAutoScroll() && el.scrollWidth > el.clientWidth + 2) {
      subPixelCarry += speedPxPerSec * dt;
      const wholePx = Math.trunc(subPixelCarry);
      if (wholePx >= 1) {
        subPixelCarry -= wholePx;
        el.scrollLeft += wholePx;
        normalizeLoop(el);
      }
    }

    rafId = requestAnimationFrame(tick);
  };

  const onWindowMouseMove = (e: MouseEvent) => {
    const el = containerRef.value;
    if (!el || !isPointerDragging) return;
    const dx = e.clientX - pointerStartX;
    if (Math.abs(dx) > 5) {
      hasDragged = true;
      isDragging.value = true;
    }
    el.scrollLeft = pointerStartScrollLeft - dx;
    const shift = normalizeLoop(el);
    if (shift !== 0) {
      pointerStartScrollLeft += shift;
    }
  };

  const onWindowMouseUp = () => {
    if (!isPointerDragging) return;
    isPointerDragging = false;
    isDragging.value = false;
    window.removeEventListener("mousemove", onWindowMouseMove);
    window.removeEventListener("mouseup", onWindowMouseUp);

    if (hasDragged) {
      suppressClick = true;
      if (suppressClickTimer) clearTimeout(suppressClickTimer);
      suppressClickTimer = setTimeout(() => {
        suppressClick = false;
      }, 60);
    }
    hasDragged = false;
  };

  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0 || !isEnabled()) return;
    const el = containerRef.value;
    if (!el) return;

    isPointerDragging = true;
    hasDragged = false;
    pointerStartX = e.clientX;
    pointerStartScrollLeft = el.scrollLeft;

    window.addEventListener("mousemove", onWindowMouseMove);
    window.addEventListener("mouseup", onWindowMouseUp);
  };

  const onMouseEnter = () => {
    isHovered = true;
  };

  const onMouseLeave = () => {
    isHovered = false;
  };

  const onFocusIn = () => {
    isFocused = true;
  };

  const onFocusOut = () => {
    isFocused = false;
  };

  const onTouchStart = () => {
    if (touchResumeTimer) {
      clearTimeout(touchResumeTimer);
      touchResumeTimer = null;
    }
    isTouching = true;
  };

  const onTouchEnd = () => {
    if (touchResumeTimer) clearTimeout(touchResumeTimer);
    touchResumeTimer = setTimeout(() => {
      isTouching = false;
      touchResumeTimer = null;
    }, 1400);
  };

  const onScroll = () => {
    const el = containerRef.value;
    if (!el || !isEnabled() || isPointerDragging) return;
    normalizeLoop(el);
  };

  const onWheel = (e: WheelEvent) => {
    if (!isEnabled()) return;
    if (Math.abs(e.deltaX) > 0 || e.shiftKey) {
      isWheelActive = true;
      if (wheelResumeTimer) clearTimeout(wheelResumeTimer);
      wheelResumeTimer = setTimeout(() => {
        isWheelActive = false;
        wheelResumeTimer = null;
      }, 800);
    }
  };

  const onClickCapture = (e: MouseEvent) => {
    if (!suppressClick) return;
    e.preventDefault();
    e.stopPropagation();
    suppressClick = false;
    if (suppressClickTimer) {
      clearTimeout(suppressClickTimer);
      suppressClickTimer = null;
    }
  };

  onMounted(() => {
    nextTick(() => {
      initScrollPosition();
      rafId = requestAnimationFrame(tick);
    });
  });

  if (import.meta.client) {
    watch(containerRef, (el) => {
      if (el) {
        nextTick(initScrollPosition);
      }
    });
  }

  onBeforeUnmount(() => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    if (touchResumeTimer) clearTimeout(touchResumeTimer);
    if (wheelResumeTimer) clearTimeout(wheelResumeTimer);
    if (suppressClickTimer) clearTimeout(suppressClickTimer);
    if (typeof window !== "undefined") {
      window.removeEventListener("mousemove", onWindowMouseMove);
      window.removeEventListener("mouseup", onWindowMouseUp);
    }
  });

  return {
    isDragging,
    onMouseDown,
    onMouseEnter,
    onMouseLeave,
    onFocusIn,
    onFocusOut,
    onTouchStart,
    onTouchEnd,
    onTouchCancel: onTouchEnd,
    onScroll,
    onWheel,
    onClickCapture,
  };
}
