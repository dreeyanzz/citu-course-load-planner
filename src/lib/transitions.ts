export const transitions = {
  spring: {
    type: "spring" as const,
    stiffness: 340,
    damping: 28,
    mass: 0.9,
  },
  springSnappy: {
    type: "spring" as const,
    stiffness: 480,
    damping: 32,
  },
  springTab: {
    type: "spring" as const,
    stiffness: 500,
    damping: 34,
  },
  smooth: {
    type: "tween" as const,
    duration: 0.24,
    ease: [0.22, 1, 0.36, 1] as const,
  },
} as const;
