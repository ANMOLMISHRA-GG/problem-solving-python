import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

interface LusionCardProps {
  children: React.ReactNode;
  className?: string;
  index?: number;
  hoverable?: boolean;
  tiltStrength?: number;
}

/**
 * Editorial card container with Lusion-inspired 3D perspective tilt,
 * cursor-tracked radial spotlight sheen, and quint-out entrance animation.
 */
export const LusionCard: React.FC<LusionCardProps> = ({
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

  const spotlightBg = useMotionTemplate`radial-gradient(340px circle at ${spotX}px ${spotY}px, rgba(136, 19, 55, 0.085), transparent 72%)`;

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
    <div style={{ perspective: 1000 }} className="h-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={hoverable ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
        initial={{ opacity: 0, y: 22, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{
          duration: 0.55,
          delay: Math.min(index * 0.06, 0.3),
          ease: [0.16, 1, 0.3, 1],
        }}
        whileHover={hoverable ? { y: -6 } : undefined}
        className={`group relative h-full overflow-hidden rounded-2xl border border-[#e6e3dc] bg-white shadow-[0_6px_24px_-12px_rgba(20,21,25,0.08)] transition-[border-color,box-shadow] duration-300 hover:border-[#cfc9be] hover:shadow-[0_22px_44px_-18px_rgba(20,21,25,0.16)] dark:border-zinc-800 dark:bg-[#141418] dark:hover:border-zinc-700 ${className}`}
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
    </div>
  );
};
