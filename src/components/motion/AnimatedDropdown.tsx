import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { dropdownVariants } from '../../animations/variants';

interface AnimatedDropdownProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

export const AnimatedDropdown: React.FC<AnimatedDropdownProps> = ({
  open,
  children,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={prefersReduced ? undefined : dropdownVariants}
          initial={prefersReduced ? { opacity: 1 } : 'hidden'}
          animate={prefersReduced ? { opacity: 1 } : 'visible'}
          exit={prefersReduced ? { opacity: 0 } : 'exit'}
          className={`origin-top-right ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
