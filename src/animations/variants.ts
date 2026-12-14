import type { Variants } from 'motion/react';
import { MOTION_DURATIONS, MOTION_EASINGS } from './motion-config';
import {
  cardTransition,
  drawerExitTransition,
  drawerTransition,
  dropdownExitTransition,
  dropdownTransition,
  modalExitTransition,
  modalTransition,
  pageExitTransition,
  pageTransition,
} from './transitions';

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: pageTransition },
  exit: { opacity: 0, y: -4, transition: pageExitTransition },
};

export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: MOTION_DURATIONS.card, ease: MOTION_EASINGS.easeOut },
  },
};

export const fadeInUpVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: cardTransition,
  },
};

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.03,
    },
  },
};

export const staggerFastContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.035,
      delayChildren: 0.01,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: cardTransition,
  },
};

export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: cardTransition,
  },
};

export const modalBackdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.2, ease: MOTION_EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.16, ease: MOTION_EASINGS.easeIn },
  },
};

export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: modalTransition,
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 4,
    transition: modalExitTransition,
  },
};

export const drawerBackdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.22, ease: MOTION_EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.18, ease: MOTION_EASINGS.easeIn },
  },
};

export const drawerPanelRightVariants: Variants = {
  hidden: { x: '100%', opacity: 0.9 },
  visible: { x: 0, opacity: 1, transition: drawerTransition },
  exit: { x: '100%', opacity: 0.9, transition: drawerExitTransition },
};

export const drawerPanelLeftVariants: Variants = {
  hidden: { x: '-100%', opacity: 0.9 },
  visible: { x: 0, opacity: 1, transition: drawerTransition },
  exit: { x: '-100%', opacity: 0.9, transition: drawerExitTransition },
};

export const dropdownVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: -6 },
  visible: { opacity: 1, scale: 1, y: 0, transition: dropdownTransition },
  exit: { opacity: 0, scale: 0.97, y: -4, transition: dropdownExitTransition },
};

export const toastVariants: Variants = {
  hidden: { opacity: 0, x: 24, scale: 0.96 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.24, ease: MOTION_EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    x: 24,
    scale: 0.96,
    transition: { duration: 0.18, ease: MOTION_EASINGS.easeIn },
  },
};

export const messageBubbleVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: MOTION_EASINGS.easeOut },
  },
};

export const formErrorVariants: Variants = {
  hidden: { opacity: 0, y: -4, height: 0 },
  visible: {
    opacity: 1,
    y: 0,
    height: 'auto',
    transition: { duration: 0.2, ease: MOTION_EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    y: -4,
    height: 0,
    transition: { duration: 0.15, ease: MOTION_EASINGS.easeIn },
  },
};

export const collapseVariants: Variants = {
  hidden: { opacity: 0, height: 0 },
  visible: {
    opacity: 1,
    height: 'auto',
    transition: { duration: 0.24, ease: MOTION_EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: { duration: 0.18, ease: MOTION_EASINGS.easeIn },
  },
};
