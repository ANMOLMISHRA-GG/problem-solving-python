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
 * Interactive 60fps Canvas fluid mesh & flowing silk ribbon background
 * harmonized to Warm Alabaster, Deep Charcoal, Editorial Burgundy, and Slate Sapphire.
 */
export const AmbientCanvasBackground: React.FC<{ theme: 'light' | 'dark' }> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const pointer = {
      x: width * 0.65,
      y: height * 0.35,
      tx: width * 0.65,
      ty: height * 0.35,
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handlePointerMove = (e: MouseEvent) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handlePointerMove, { passive: true });

    let rafId = 0;
    let t = 0;

    const renderFrame = () => {
      t += reducedMotion ? 0 : 0.008;

      // Smooth spring lerp toward pointer
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      ctx.clearRect(0, 0, width, height);

      const isDark = theme === 'dark';

      // 1. Drifting Slate Sapphire & Burgundy Fluid Orbs
      const blobs = [
        {
          x: width * 0.78 + Math.sin(t * 0.9) * 90 + (pointer.x - width * 0.5) * 0.06,
          y: height * 0.22 + Math.cos(t * 0.7) * 70 + (pointer.y - height * 0.5) * 0.06,
          r: Math.max(width, height) * 0.42,
          color: isDark ? 'rgba(59, 110, 156, 0.16)' : 'rgba(43, 84, 126, 0.13)',
        },
        {
          x: width * 0.2 + Math.cos(t * 0.8) * 85 - (pointer.x - width * 0.5) * 0.04,
          y: height * 0.72 + Math.sin(t * 0.6) * 65 - (pointer.y - height * 0.5) * 0.04,
          r: Math.max(width, height) * 0.38,
          color: isDark ? 'rgba(190, 24, 93, 0.11)' : 'rgba(136, 19, 55, 0.075)',
        },
        {
          x: pointer.x,
          y: pointer.y,
          r: Math.max(width, height) * 0.28,
          color: isDark ? 'rgba(91, 134, 176, 0.11)' : 'rgba(91, 134, 176, 0.11)',
        },
      ];

      for (const blob of blobs) {
        const grad = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
        grad.addColorStop(0, blob.color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(blob.x, blob.y, blob.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Subtle Flowing Topographic Silk Waves reacting gently to pointer
      const waveCount = 3;
      for (let w = 0; w < waveCount; w += 1) {
        ctx.beginPath();
        const baseY = height * (0.28 + w * 0.22);
        const amp = 26 + w * 10;
        const freq = 0.0022 + w * 0.0006;
        const phase = t * (1.2 + w * 0.35) + w * 1.4;

        for (let x = 0; x <= width; x += 28) {
          const distToMouse = Math.hypot(x - pointer.x, baseY - pointer.y);
          const pull = Math.max(0, 1 - distToMouse / 320) * ((pointer.y - baseY) * 0.18);
          const y = baseY + Math.sin(x * freq + phase) * amp + pull;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle =
          w === 1
            ? isDark
              ? 'rgba(251, 113, 133, 0.12)'
              : 'rgba(136, 19, 55, 0.09)'
            : isDark
              ? 'rgba(148, 163, 184, 0.11)'
              : 'rgba(43, 84, 126, 0.11)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handlePointerMove);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
};

/**
 * Top hairline scroll-progress animation indicator.
 */
export const ScrollProgressAnimation: React.FC = () => {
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
      className="fixed left-0 right-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-[#2b547e] via-[#881337] to-[#2b547e] dark:from-sky-400 dark:via-rose-400 dark:to-sky-400"
    />
  );
};

/**
 * Smooth spring-lagged desktop cursor animation ring that reacts over interactive targets.
 */
export const CursorAnimation: React.FC = () => {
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
          ? 'rgba(43, 84, 126, 0.6)'
          : 'rgba(20, 21, 25, 0.25)',
        backgroundColor: isHoveringInteractive
          ? 'rgba(43, 84, 126, 0.07)'
          : 'rgba(0, 0, 0, 0)',
      }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="pointer-events-none fixed left-0 top-0 z-50 rounded-full border dark:border-zinc-400/40"
    />
  );
};

interface SplitTextAnimationProps {
  text: string;
  className?: string;
  delay?: number;
}

/**
 * Masked word-by-word upward text reveal animation.
 */
export const SplitTextAnimation: React.FC<SplitTextAnimationProps> = ({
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
 * Continuous seamless horizontal marquee animation band.
 */
export const MarqueeAnimation: React.FC<{ items: string[] }> = ({ items }) => {
  const repeated = [...items, ...items];
  return (
    <div className="relative z-10 overflow-hidden border-y border-[#e6e3dc] bg-white/85 py-3.5 backdrop-blur-sm dark:border-zinc-800 dark:bg-[#141418]/85">
      <motion.div
        className="flex w-max items-center gap-8 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      >
        {repeated.map((item, idx) => (
          <div key={`${item}-${idx}`} className="flex items-center gap-8">
            <span className="font-mono-code text-[11px] font-semibold tracking-[0.18em] text-[#2b547e] uppercase dark:text-sky-300">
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
 * Magnetic hover animation wrapper for primary CTA buttons.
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
