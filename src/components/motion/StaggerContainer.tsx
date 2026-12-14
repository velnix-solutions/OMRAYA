import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  staggerContainerVariants,
  staggerFastContainerVariants,
  staggerItemVariants,
} from '../../animations/variants';
import { MOTION_VIEWPORT } from '../../animations/motion-config';

interface StaggerContainerProps {
  children: React.ReactNode;
  className?: string;
  fast?: boolean;
  inView?: boolean;
}

export const StaggerContainer: React.FC<StaggerContainerProps> = ({
  children,
  className = '',
  fast = false,
  inView = false,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const variants = fast ? staggerFastContainerVariants : staggerContainerVariants;

  if (inView) {
    return (
      <motion.div
        variants={variants}
        initial="hidden"
        whileInView="visible"
        viewport={MOTION_VIEWPORT}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div variants={variants} initial="hidden" animate="visible" className={className}>
      {children}
    </motion.div>
  );
};

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerItem: React.FC<StaggerItemProps> = ({ children, className = '' }) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={staggerItemVariants} className={className}>
      {children}
    </motion.div>
  );
};
