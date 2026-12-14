export const MOTION_DURATIONS = {
  micro: 0.15,
  button: 0.18,
  dropdown: 0.2,
  card: 0.36,
  modal: 0.24,
  drawer: 0.3,
  page: 0.28,
  chart: 0.55,
} as const;

export const MOTION_EASINGS = {
  easeOut: [0.22, 1, 0.36, 1] as const,
  easeIn: [0.4, 0, 1, 1] as const,
  easeInOut: [0.4, 0, 0.2, 1] as const,
};

export const MOTION_SPRINGS = {
  snappy: {
    type: 'spring' as const,
    stiffness: 420,
    damping: 32,
    mass: 0.8,
  },
  gentle: {
    type: 'spring' as const,
    stiffness: 300,
    damping: 28,
    mass: 0.9,
  },
  drawer: {
    type: 'spring' as const,
    stiffness: 340,
    damping: 34,
    mass: 0.95,
  },
};

export const MOTION_VIEWPORT = {
  once: true,
  amount: 0.15,
} as const;
