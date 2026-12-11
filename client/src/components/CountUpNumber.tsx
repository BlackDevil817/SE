import React, { useEffect, useRef } from 'react';
import { animateNumericValue } from '../motion/gsapPrimitives';

interface CountUpNumberProps {
  value: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

export const CountUpNumber: React.FC<CountUpNumberProps> = ({
  value,
  suffix = '',
  prefix = '',
  className = '',
}) => {
  const spanRef = useRef<HTMLSpanElement>(null);
  const prevValueRef = useRef<number>(0);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    const from = prevValueRef.current;
    prevValueRef.current = value;
    const tween = animateNumericValue(
      el,
      from,
      value,
      (n) => `${prefix}${n}${suffix}`,
      0.6
    );
    return () => {
      tween?.kill();
    };
  }, [value, prefix, suffix]);

  return (
    <span ref={spanRef} className={`font-mono-tabular ${className}`}>
      {prefix}
      {value}
      {suffix}
    </span>
  );
};
