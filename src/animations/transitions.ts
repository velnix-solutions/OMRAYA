import type { Transition } from 'motion/react';
import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_SPRINGS } from './motion-config';

export const pageTransition: Transition = {
  duration: MOTION_DURATIONS.page,
  ease: MOTION_EASINGS.easeOut,
};

export const pageExitTransition: Transition = {
  duration: 0.18,
  ease: MOTION_EASINGS.easeIn,
};

export const cardTransition: Transition = {
  duration: MOTION_DURATIONS.card,
  ease: MOTION_EASINGS.easeOut,
};

export const modalTransition: Transition = {
  duration: MOTION_DURATIONS.modal,
  ease: MOTION_EASINGS.easeOut,
};

export const modalExitTransition: Transition = {
  duration: 0.16,
  ease: MOTION_EASINGS.easeIn,
};

export const drawerTransition: Transition = MOTION_SPRINGS.drawer;

export const drawerExitTransition: Transition = {
  duration: 0.22,
  ease: MOTION_EASINGS.easeIn,
};

export const dropdownTransition: Transition = {
  duration: MOTION_DURATIONS.dropdown,
  ease: MOTION_EASINGS.easeOut,
};

export const dropdownExitTransition: Transition = {
  duration: 0.14,
  ease: MOTION_EASINGS.easeIn,
};

export const microTransition: Transition = {
  duration: MOTION_DURATIONS.micro,
  ease: MOTION_EASINGS.easeOut,
};

export const chartTransition: Transition = {
  duration: MOTION_DURATIONS.chart,
  ease: MOTION_EASINGS.easeOut,
};

export const reducedTransition: Transition = {
  duration: 0.01,
};
