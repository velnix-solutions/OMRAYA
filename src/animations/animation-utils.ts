import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_VIEWPORT } from './motion-config';

export function getStaggerDelay(index: number, step = 0.045, max = 0.32): number {
  return Math.min(index * step, max);
}

export function getViewportOnceProps(reducedMotion: boolean | null) {
  if (reducedMotion) {
    return {};
  }
  return {
    initial: 'hidden',
    whileInView: 'visible',
    viewport: MOTION_VIEWPORT,
  } as const;
}

export function getButtonMotionProps(reducedMotion: boolean | null) {
  if (reducedMotion) {
    return {};
  }
  return {
    whileHover: { y: -1 },
    whileTap: { scale: 0.98 },
    transition: { duration: MOTION_DURATIONS.button, ease: MOTION_EASINGS.easeOut },
  } as const;
}

export function getCardHoverProps(reducedMotion: boolean | null) {
  if (reducedMotion) {
    return {};
  }
  return {
    whileHover: { y: -2 },
    transition: { duration: MOTION_DURATIONS.button, ease: MOTION_EASINGS.easeOut },
  } as const;
}
