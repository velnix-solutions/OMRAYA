import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_VIEWPORT } from '../../animations/motion-config';

type Direction = 'up' | 'down' | 'left' | 'right' | 'none';

interface FadeInProps {
  children: React.ReactNode;
  direction?: Direction;
  delay?: number;
  duration?: number;
  distance?: number;
  inView?: boolean;
  className?: string;
}

const getOffset = (direction: Direction, distance: number) => {
  switch (direction) {
    case 'up':
      return { x: 0, y: distance };
    case 'down':
      return { x: 0, y: -distance };
    case 'left':
      return { x: distance, y: 0 };
    case 'right':
      return { x: -distance, y: 0 };
    case 'none':
    default:
      return { x: 0, y: 0 };
  }
};

export const FadeIn: React.FC<FadeInProps> = ({
  children,
  direction = 'up',
  delay = 0,
  duration = MOTION_DURATIONS.card,
  distance = 14,
  inView = false,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const offset = getOffset(direction, distance);
  const initialState = { opacity: 0, ...offset };
  const targetState = { opacity: 1, x: 0, y: 0 };

  if (inView) {
    return (
      <motion.div
        initial={initialState}
        whileInView={targetState}
        viewport={MOTION_VIEWPORT}
        transition={{ duration, delay, ease: MOTION_EASINGS.easeOut }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initialState}
      animate={targetState}
      transition={{ duration, delay, ease: MOTION_EASINGS.easeOut }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
