import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
} from 'framer-motion';

/**
 * Top hairline scroll-progress indicator inspired by Lusion.co.
 */
export const LusionScrollProgress: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed left-0 right-0 top-0 z-50 h-[2.5px] origin-left bg-[#881337] dark:bg-rose-400"
    />
  );
};

/**
 * Smooth spring-lagged desktop cursor ring that subtly reacts over interactive targets.
 */
export const LusionCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { stiffness: 280, damping: 26, mass: 0.5 });
  const ringY = useSpring(mouseY, { stiffness: 280, damping: 26, mass: 0.5 });

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    setEnabled(true);

    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, input, select, textarea, [role="button"]')
      );
      setIsHoveringInteractive(interactive);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [mouseX, mouseY]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{
        x: ringX,
        y: ringY,
        translateX: '-50%',
        translateY: '-50%',
      }}
      animate={{
        width: isHoveringInteractive ? 40 : 24,
        height: isHoveringInteractive ? 40 : 24,
        borderColor: isHoveringInteractive
          ? 'rgba(136, 19, 55, 0.55)'
          : 'rgba(20, 21, 25, 0.28)',
        backgroundColor: isHoveringInteractive
          ? 'rgba(136, 19, 55, 0.06)'
          : 'rgba(0, 0, 0, 0)',
      }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="pointer-events-none fixed left-0 top-0 z-50 rounded-full border dark:border-zinc-400/40"
    />
  );
};

interface LusionSplitTextProps {
  text: string;
  className?: string;
  delay?: number;
}

/**
 * Masked word-by-word upward reveal characteristic of Lusion typography transitions.
 */
export const LusionSplitText: React.FC<LusionSplitTextProps> = ({
  text,
  className = '',
  delay = 0,
}) => {
  const words = text.split(' ');
  return (
    <span className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: '110%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: 0.65,
              delay: delay + idx * 0.05,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        </span>
      ))}
    </span>
  );
};

/**
 * Continuous seamless kinetic marquee band.
 */
export const LusionMarquee: React.FC<{ items: string[] }> = ({ items }) => {
  const repeated = [...items, ...items];
  return (
    <div className="overflow-hidden border-y border-[#e6e3dc] bg-white py-3.5 dark:border-zinc-800 dark:bg-[#141418]">
      <motion.div
        className="flex w-max items-center gap-8 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      >
        {repeated.map((item, idx) => (
          <div key={`${item}-${idx}`} className="flex items-center gap-8">
            <span className="font-mono-code text-[11px] font-semibold tracking-[0.18em] text-[#575b66] uppercase dark:text-zinc-400">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#881337] dark:bg-rose-400" />
          </div>
        ))}
      </motion.div>
    </div>
  );
};

/**
 * Smoothly animates a numeric value whenever it changes or enters the viewport.
 */
export const AnimatedCounter: React.FC<{ value: number }> = ({ value }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true });
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (!isInView) return;
    const controls = animate(0, value, {
      duration: 0.85,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, isInView]);

  return <span ref={ref}>{displayValue}</span>;
};

/**
 * Magnetic hover wrapper for primary CTA buttons.
 */
export const MagneticWrap: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 300, damping: 20 });
  const springY = useSpring(y, { stiffness: 300, damping: 20 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
    x.set(dx);
    y.set(dy);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={{ x: springX, y: springY }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
};
