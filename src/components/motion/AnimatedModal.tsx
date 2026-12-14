import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { modalBackdropVariants, modalPanelVariants } from '../../animations/variants';

interface AnimatedModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  panelClassName?: string;
  backdropClassName?: string;
  ariaLabelledBy?: string;
  ariaLabel?: string;
}

export const AnimatedModal: React.FC<AnimatedModalProps> = ({
  open,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
  panelClassName = 'bg-pure-white border border-border rounded-lg shadow-2xl overflow-hidden',
  backdropClassName = 'fixed inset-0 z-50 bg-midnight/60 backdrop-blur-[2px] flex items-center justify-center p-gutter-md',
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={ariaLabelledBy}
          aria-label={ariaLabel}
          variants={prefersReduced ? undefined : modalBackdropVariants}
          initial={prefersReduced ? { opacity: 1 } : 'hidden'}
          animate={prefersReduced ? { opacity: 1 } : 'visible'}
          exit={prefersReduced ? { opacity: 0 } : 'exit'}
          onClick={onClose}
          className={backdropClassName}
        >
          <motion.div
            variants={prefersReduced ? undefined : modalPanelVariants}
            initial={prefersReduced ? { opacity: 1 } : 'hidden'}
            animate={prefersReduced ? { opacity: 1 } : 'visible'}
            exit={prefersReduced ? { opacity: 0 } : 'exit'}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} ${panelClassName}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
