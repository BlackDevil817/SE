import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  attachGpuSpotlight,
  attachMagnetic,
  maskedHeadingReveal,
  prefersReducedMotion,
} from '../motion/gsapPrimitives';

interface SplitHeadingProps {
  children: string;
  className?: string;
  as?: 'h1' | 'h2';
}

/**
 * Pure GPU masked heading reveal (zero DOM character splitting / zero layout thrash).
 */
export const SplitHeading: React.FC<SplitHeadingProps> = ({
  children,
  className = '',
  as: Tag = 'h1',
}) => {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    return maskedHeadingReveal(ref.current);
  }, [children]);

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
};

interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon?: React.ReactNode;
}

/**
 * Magnetic CTA button with smooth vertical label roll on hover.
 */
export const MagneticButton: React.FC<MagneticButtonProps> = ({
  label,
  icon,
  className = '',
  ...rest
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const copyRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const detachMag = attachMagnetic(btn, 0.22, 0.4);

    if (prefersReducedMotion() || !lineRef.current || !copyRef.current) {
      return detachMag;
    }

    const line = lineRef.current;
    const copy = copyRef.current;
    gsap.set(copy, { yPercent: 115 });

    const onEnter = () => {
      gsap.to(line, {
        yPercent: -115,
        duration: 0.28,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      gsap.to(copy, {
        yPercent: 0,
        duration: 0.28,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    };

    const onLeave = () => {
      gsap.to(line, {
        yPercent: 0,
        duration: 0.26,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      gsap.to(copy, {
        yPercent: 115,
        duration: 0.26,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    };

    btn.addEventListener('pointerenter', onEnter);
    btn.addEventListener('pointerleave', onLeave);

    return () => {
      detachMag();
      btn.removeEventListener('pointerenter', onEnter);
      btn.removeEventListener('pointerleave', onLeave);
      gsap.killTweensOf([line, copy]);
    };
  }, []);

  return (
    <button ref={btnRef} className={className} {...rest}>
      <span
        data-magnetic-inner
        className="inline-flex items-center gap-1.5 pointer-events-none"
      >
        {icon}
        <span className="relative inline-grid overflow-hidden">
          <span ref={lineRef} className="col-start-1 row-start-1">
            {label}
          </span>
          <span
            ref={copyRef}
            aria-hidden="true"
            className="col-start-1 row-start-1 select-none"
          >
            {label}
          </span>
        </span>
      </span>
    </button>
  );
};

interface SpotlightPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  enableSpotlight?: boolean;
}

/**
 * Lightweight container with an optional GPU-only pointer orb (no CSS variable repainting!).
 */
export const SpotlightPanel = React.forwardRef<HTMLDivElement, SpotlightPanelProps>(
  ({ enableSpotlight = false, className = '', children, ...rest }, forwardedRef) => {
    const localRef = useRef<HTMLDivElement>(null);
    const orbRef = useRef<HTMLDivElement>(null);

    const setRefs = (node: HTMLDivElement | null) => {
      localRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    useLayoutEffect(() => {
      if (!enableSpotlight) return;
      return attachGpuSpotlight(localRef.current, orbRef.current);
    }, [enableSpotlight]);

    return (
      <div
        ref={setRefs}
        className={`relative ${enableSpotlight ? 'overflow-hidden' : ''} ${className}`}
        {...rest}
      >
        {enableSpotlight && (
          <div
            ref={orbRef}
            aria-hidden="true"
            style={{
              width: 360,
              height: 360,
              marginLeft: -180,
              marginTop: -180,
              opacity: 0,
              background:
                'radial-gradient(circle, var(--ng-spotlight) 0%, transparent 70%)',
              willChange: 'transform, opacity',
            }}
            className="pointer-events-none absolute top-0 left-0 z-0"
          />
        )}
        {children}
      </div>
    );
  }
);
SpotlightPanel.displayName = 'SpotlightPanel';
