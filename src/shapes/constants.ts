// Frame color palette definitions
export const FRAME_COLORS = {
  blue: { border: '#3b82f6', header: '#2563eb' },
  red: { border: '#ef4444', header: '#dc2626' },
  green: { border: '#10b981', header: '#059669' },
  orange: { border: '#f59e0b', header: '#d97706' },
  purple: { border: '#8b5cf6', header: '#7c3aed' },
  pink: { border: '#ec4899', header: '#db2777' },
  yellow: { border: '#eab308', header: '#ca8a04' },
  gray: { border: '#6b7280', header: '#4b5563' },
} as const

export type FrameColorName = keyof typeof FRAME_COLORS
