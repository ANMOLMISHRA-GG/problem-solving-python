import React, { useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';

interface LusionCardProps {
  children: React.ReactNode;
  className?: string;
  index?: number;
  hoverable?: boolean;
}

/**
 * Editorial card container with Lusion-inspired entrance easing, subtle lift,
 * and cursor-tracked radial sheen.
 */
export const LusionCard: React.FC<LusionCardProps> = ({
  children,
  className = '',
  index = 0,
  hoverable = true,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(-200);
  const rawY = useMotionValue(-200);
  const spotX = useSpring(rawX, { stiffness: 260, damping: 28 });
  const spotY = useSpring(rawY, { stiffness: 260, damping: 28 });

  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${spotX}px ${spotY}px, rgba(136, 19, 55, 0.065), transparent 72%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hoverable || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    rawX.set(e.clientX - rect.left);
    rawY.set(e.clientY - rect.top);
  };

  const handleMouseLeave = () => {
    rawX.set(-200);
    rawY.set(-200);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.05, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={hoverable ? { y: -4 } : undefined}
      className={`group relative overflow-hidden rounded-2xl border border-[#e6e3dc] bg-white transition-colors duration-300 hover:border-[#cfc9be] dark:border-zinc-800 dark:bg-[#141418] dark:hover:border-zinc-700 ${className}`}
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
