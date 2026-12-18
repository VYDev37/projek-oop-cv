import type { Transition, Variants } from 'motion/react';

export const EASE_OPERATIONAL = [0.22, 1, 0.36, 1] as const;

export const TRANSITION_FAST: Transition = {
  duration: 0.16,
  ease: EASE_OPERATIONAL,
};

export const TRANSITION_STANDARD: Transition = {
  duration: 0.22,
  ease: EASE_OPERATIONAL,
};

export const TRANSITION_EXIT: Transition = {
  duration: 0.14,
  ease: EASE_OPERATIONAL,
};

export const TRANSITION_TAB_INDICATOR: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 36,
  mass: 0.8,
};

export const tabContentVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: TRANSITION_STANDARD },
  exit: { opacity: 0, y: -4, transition: TRANSITION_EXIT },
};

export const kpiGridVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export const kpiCardVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: TRANSITION_STANDARD },
};

export const alertItemVariants: Variants = {
  initial: { opacity: 0, x: 12, scale: 0.98 },
  animate: { opacity: 1, x: 0, scale: 1, transition: TRANSITION_STANDARD },
  exit: { opacity: 0, x: -10, scale: 0.98, transition: TRANSITION_EXIT },
};

export const panelSlideVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: TRANSITION_STANDARD },
  exit: { opacity: 0, y: 6, transition: TRANSITION_EXIT },
};

export const galleryCardVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: TRANSITION_STANDARD },
};
