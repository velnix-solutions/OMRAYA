import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  drawerBackdropVariants,
  drawerPanelLeftVariants,
  drawerPanelRightVariants,
} from '../../animations/variants';

interface AnimatedDrawerProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  side?: 'left' | 'right';
  widthClass?: string;
  panelClassName?: string;
  ariaLabelledBy?: string;
  ariaLabel?: string;
}

export const AnimatedDrawer: React.FC<AnimatedDrawerProps> = ({
  open,
  onClose,
  children,
  side = 'right',
  widthClass = 'max-w-lg',
  panelClassName = 'bg-pure-white h-full overflow-y-auto shadow-2xl border-border',
  ariaLabelledBy,
  ariaLabel,
}) => {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const panelVariants = side === 'left' ? drawerPanelLeftVariants : drawerPanelRightVariants;
  const alignClass = side === 'left' ? 'justify-start' : 'justify-end';
  const borderClass = side === 'left' ? 'border-r' : 'border-l';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={ariaLabelledBy}
          aria-label={ariaLabel}
          variants={prefersReduced ? undefined : drawerBackdropVariants}
          initial={prefersReduced ? { opacity: 1 } : 'hidden'}
          animate={prefersReduced ? { opacity: 1 } : 'visible'}
          exit={prefersReduced ? { opacity: 0 } : 'exit'}
          onClick={onClose}
          className={`fixed inset-0 z-50 bg-midnight/60 backdrop-blur-[2px] flex ${alignClass}`}
        >
          <motion.div
            variants={prefersReduced ? undefined : panelVariants}
            initial={prefersReduced ? { opacity: 1 } : 'hidden'}
            animate={prefersReduced ? { opacity: 1 } : 'visible'}
            exit={prefersReduced ? { opacity: 0 } : 'exit'}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${widthClass} ${borderClass} ${panelClassName}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
