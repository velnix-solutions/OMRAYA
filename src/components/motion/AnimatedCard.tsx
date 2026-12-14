import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_VIEWPORT } from '../../animations/motion-config';
import { cardVariants } from '../../animations/variants';

interface AnimatedCardProps {
  children: React.ReactNode;
  className?: string;
  hoverLift?: boolean;
  delay?: number;
  inView?: boolean;
  onClick?: () => void;
}

export const AnimatedCard: React.FC<AnimatedCardProps> = ({
  children,
  className = '',
  hoverLift = true,
  delay = 0,
  inView = false,
  onClick,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <div onClick={onClick} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      variants={cardVariants}
      initial={inView ? 'hidden' : { opacity: 0, y: 12 }}
      animate={inView ? undefined : { opacity: 1, y: 0 }}
      whileInView={inView ? 'visible' : undefined}
      viewport={inView ? MOTION_VIEWPORT : undefined}
      whileHover={hoverLift ? { y: -2 } : undefined}
      transition={{ duration: MOTION_DURATIONS.card, delay, ease: MOTION_EASINGS.easeOut }}
      onClick={onClick}
      className={className}
    >
      {children}
    </motion.div>
  );
};
