import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

interface AnimationCardProps {
  children: React.ReactNode;
  className?: string;
  index?: number;
  hoverable?: boolean;
  tiltStrength?: number;
}

/**
 * Single-element editorial card container with 3D perspective tilt,
 * cursor-tracked radial spotlight sheen, and smooth entrance animation.
 * No extra outer wrapper div so CSS Grid col-span-* and margin utilities apply directly.
 */
export const AnimationCard: React.FC<AnimationCardProps> = ({
  children,
  className = '',
  index = 0,
  hoverable = true,
  tiltStrength = 5,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(-300);
  const rawY = useMotionValue(-300);
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);

  const spotX = useSpring(rawX, { stiffness: 240, damping: 26 });
  const spotY = useSpring(rawY, { stiffness: 240, damping: 26 });

  const rotateX = useSpring(
    useTransform(normY, [-0.5, 0.5], [tiltStrength, -tiltStrength]),
    { stiffness: 220, damping: 24 }
  );
  const rotateY = useSpring(
    useTransform(normX, [-0.5, 0.5], [-tiltStrength, tiltStrength]),
    { stiffness: 220, damping: 24 }
  );

  const spotlightBg = useMotionTemplate`radial-gradient(340px circle at ${spotX}px ${spotY}px, rgba(43, 84, 126, 0.09), rgba(136, 19, 55, 0.05) 45%, transparent 75%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hoverable || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    rawX.set(localX);
    rawY.set(localY);
    normX.set(localX / rect.width - 0.5);
    normY.set(localY / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    rawX.set(-300);
    rawY.set(-300);
    normX.set(0);
    normY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        hoverable
          ? { transformPerspective: 1000, rotateX, rotateY }
          : undefined
      }
      initial={{ opacity: 0.92, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: 0.5,
        delay: Math.min(index * 0.06, 0.28),
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={hoverable ? { y: -5 } : undefined}
      className={`group relative overflow-hidden rounded-2xl border border-[#e6e3dc] bg-white/95 shadow-[0_8px_28px_-14px_rgba(20,21,25,0.08)] backdrop-blur-xs transition-[border-color,box-shadow] duration-300 hover:border-[#c8d4e0] hover:shadow-[0_24px_48px_-18px_rgba(43,84,126,0.16)] dark:border-zinc-800 dark:bg-[#141418]/95 dark:hover:border-slate-700 ${className}`}
    >
      {hoverable && (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBg }}
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
};
