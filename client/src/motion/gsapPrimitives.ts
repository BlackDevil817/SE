import gsap from 'gsap';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(Flip);

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  const choice = document.documentElement.dataset.motion;
  if (choice === 'reduced') return true;
  if (choice === 'full') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function finePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * Pure GPU clip-path + translateY masked reveal for headings (zero DOM splitting / zero layout thrash).
 */
export function maskedHeadingReveal(
  element: HTMLElement | null,
  delay = 0
): () => void {
  if (!element || prefersReducedMotion()) return () => {};
  const tween = gsap.fromTo(
    element,
    {
      clipPath: 'inset(0% 0% 100% 0%)',
      y: 12,
      opacity: 0.2,
    },
    {
      clipPath: 'inset(0% 0% 0% 0%)',
      y: 0,
      opacity: 1,
      duration: 0.42,
      delay,
      ease: 'power3.out',
      clearProps: 'clipPath,transform,opacity',
    }
  );
  return () => {
    tween.kill();
  };
}

/**
 * Slides and stretches the command-bar indicator under the active tab.
 */
export function moveTabIndicator(
  indicator: HTMLElement,
  tab: HTMLElement,
  immediate = false
): gsap.core.Timeline {
  const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
  const parent = indicator.offsetParent as HTMLElement | null;
  if (!parent) return tl;

  const pRect = parent.getBoundingClientRect();
  const tRect = tab.getBoundingClientRect();
  const targetX = tRect.left - pRect.left;
  const targetW = tRect.width;

  if (immediate || prefersReducedMotion()) {
    return tl.set(indicator, { x: targetX, width: targetW, opacity: 1 });
  }

  const currentX = Number(gsap.getProperty(indicator, 'x')) || 0;
  const currentW = indicator.getBoundingClientRect().width || targetW;
  const minLeft = Math.min(currentX, targetX);
  const maxRight = Math.max(currentX + currentW, targetX + targetW);

  return tl
    .set(indicator, { opacity: 1 })
    .to(indicator, {
      x: minLeft,
      width: maxRight - minLeft,
      duration: 0.11,
      ease: 'power2.in',
    })
    .to(indicator, {
      x: targetX,
      width: targetW,
      duration: 0.24,
      ease: 'back.out(1.5)',
    });
}

/**
 * Animates a numeric KPI value smoothly while preserving decimal places.
 */
export function animateNumericValue(
  el: HTMLElement,
  from: number,
  to: number,
  format: (val: number) => string,
  duration = 0.55
): gsap.core.Tween | null {
  if (prefersReducedMotion() || from === to) {
    el.textContent = format(to);
    return null;
  }
  const decimals = (String(to).split('.')[1] ?? '').length;
  const factor = Math.pow(10, decimals);
  const state = { value: from };
  return gsap.to(state, {
    value: to,
    duration,
    ease: 'power3.out',
    overwrite: 'auto',
    onUpdate: () => {
      const rounded =
        decimals > 0
          ? Math.round(state.value * factor) / factor
          : Math.round(state.value);
      el.textContent = format(rounded);
    },
    onComplete: () => {
      el.textContent = format(to);
    },
  });
}

/**
 * Crisp GPU-only panel transition on tab switch.
 */
export function animatePanelEnter(
  panel: HTMLElement,
  direction: 1 | -1 | 0 = 0
): gsap.core.Tween | null {
  if (prefersReducedMotion()) return null;
  return gsap.fromTo(
    panel,
    {
      opacity: 0.25,
      x: direction * 18,
    },
    {
      opacity: 1,
      x: 0,
      duration: 0.28,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    }
  );
}

/**
 * Live gate-board highlight pulse for relocated or updated items (zero layout shift).
 */
export function flashGateAlert(el: HTMLElement): gsap.core.Timeline | null {
  if (prefersReducedMotion()) return null;
  const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
  return tl.fromTo(
    el,
    { boxShadow: '0 0 0 2px #FFD400' },
    {
      boxShadow: '0 0 0 0px rgba(255, 212, 0, 0)',
      duration: 0.75,
      ease: 'power2.out',
      clearProps: 'boxShadow',
    }
  );
}

/**
 * Lightweight GPU-only spotlight orb (moves a single child layer with translate3d — zero parent paint thrash!).
 */
export function attachGpuSpotlight(
  container: HTMLElement | null,
  orb: HTMLElement | null
): () => void {
  if (!container || !orb || prefersReducedMotion() || !finePointer()) {
    return () => {};
  }
  const xTo = gsap.quickTo(orb, 'x', { duration: 0.28, ease: 'power3.out' });
  const yTo = gsap.quickTo(orb, 'y', { duration: 0.28, ease: 'power3.out' });

  const onEnter = () => {
    gsap.to(orb, { opacity: 1, duration: 0.2, overwrite: 'auto' });
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const rect = container.getBoundingClientRect();
    xTo(e.clientX - rect.left);
    yTo(e.clientY - rect.top);
  };
  const onLeave = () => {
    gsap.to(orb, { opacity: 0, duration: 0.25, overwrite: 'auto' });
  };

  container.addEventListener('pointerenter', onEnter);
  container.addEventListener('pointermove', onMove);
  container.addEventListener('pointerleave', onLeave);

  return () => {
    container.removeEventListener('pointerenter', onEnter);
    container.removeEventListener('pointermove', onMove);
    container.removeEventListener('pointerleave', onLeave);
    gsap.killTweensOf(orb);
  };
}

/**
 * Attaches magnetic pull + optional inner label parallax on compact CTA buttons.
 */
export function attachMagnetic(
  target: HTMLElement | null,
  strength = 0.22,
  inner = 0.4
): () => void {
  if (!target || prefersReducedMotion() || !finePointer()) return () => {};
  let center = { x: 0, y: 0 };

  const measure = () => {
    const rect = target.getBoundingClientRect();
    const x = Number(gsap.getProperty(target, 'x')) || 0;
    const y = Number(gsap.getProperty(target, 'y')) || 0;
    center = {
      x: rect.left - x + rect.width / 2,
      y: rect.top - y + rect.height / 2,
    };
  };

  const label = target.querySelector<HTMLElement>('[data-magnetic-inner]');
  const xTo = gsap.quickTo(target, 'x', { duration: 0.3, ease: 'power3.out' });
  const yTo = gsap.quickTo(target, 'y', { duration: 0.3, ease: 'power3.out' });
  const innerX = label
    ? gsap.quickTo(label, 'x', { duration: 0.3, ease: 'power3.out' })
    : null;
  const innerY = label
    ? gsap.quickTo(label, 'y', { duration: 0.3, ease: 'power3.out' })
    : null;

  const onEnter = () => measure();
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const dx = (e.clientX - center.x) * strength;
    const dy = (e.clientY - center.y) * strength;
    xTo(dx);
    yTo(dy);
    innerX?.(dx * inner);
    innerY?.(dy * inner);
  };
  const onLeave = () => {
    xTo(0);
    yTo(0);
    innerX?.(0);
    innerY?.(0);
  };

  target.addEventListener('pointerenter', onEnter);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerleave', onLeave);

  return () => {
    target.removeEventListener('pointerenter', onEnter);
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('pointerleave', onLeave);
    gsap.killTweensOf(target);
    gsap.set(target, { clearProps: 'transform,x,y' });
    if (label) {
      gsap.killTweensOf(label);
      gsap.set(label, { clearProps: 'transform,x,y' });
    }
  };
}

/**
 * Safe GSAP Flip helper for filter switches (always cleans inline transforms on finish or interrupt).
 */
export function captureFlipState(elements: Element[] | NodeListOf<Element>) {
  const arr = Array.from(elements);
  if (!arr.length || prefersReducedMotion()) return null;
  return Flip.getState(arr);
}

export function playFlipState(
  state: Flip.FlipState | null,
  targets: Element[] | NodeListOf<Element>,
  duration = 0.34
): gsap.core.Timeline | null {
  const arr = Array.from(targets);
  if (!state || !arr.length || prefersReducedMotion()) return null;
  return Flip.from(state, {
    targets: arr,
    duration,
    ease: 'power3.out',
    stagger: 0.01,
    simple: true,
    onComplete: () => {
      gsap.set(arr, { clearProps: 'transform,opacity' });
    },
  });
}
