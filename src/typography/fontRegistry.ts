// Curated list of popular Google Fonts with their available weights
// This provides quick access without needing to fetch the full Google Fonts API

import { FontMetadata, FontCategory } from './types'

// Popular fonts with their available weights
// Each font lists the weights available from Google Fonts
export const POPULAR_FONTS: FontMetadata[] = [
  // Sans-serif fonts
  { family: 'Inter', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Roboto', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 900, style: 'normal' }, { weight: 100, style: 'italic' }, { weight: 300, style: 'italic' }, { weight: 400, style: 'italic' }, { weight: 500, style: 'italic' }, { weight: 700, style: 'italic' }, { weight: 900, style: 'italic' }], subsets: ['latin'] },
  { family: 'Open Sans', category: 'sans-serif', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }], subsets: ['latin'] },
  { family: 'Lato', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Montserrat', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Poppins', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Nunito', category: 'sans-serif', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Raleway', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Work Sans', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Oswald', category: 'sans-serif', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Source Sans 3', category: 'sans-serif', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Rubik', category: 'sans-serif', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Quicksand', category: 'sans-serif', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Manrope', category: 'sans-serif', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }], subsets: ['latin'] },
  { family: 'DM Sans', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Barlow', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Mulish', category: 'sans-serif', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Outfit', category: 'sans-serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Space Grotesk', category: 'sans-serif', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Plus Jakarta Sans', category: 'sans-serif', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }], subsets: ['latin'] },

  // Serif fonts
  { family: 'Merriweather', category: 'serif', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Playfair Display', category: 'serif', variants: [{ weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Lora', category: 'serif', variants: [{ weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Roboto Slab', category: 'serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'PT Serif', category: 'serif', variants: [{ weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Noto Serif', category: 'serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Source Serif 4', category: 'serif', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Libre Baskerville', category: 'serif', variants: [{ weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Cormorant Garamond', category: 'serif', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'EB Garamond', category: 'serif', variants: [{ weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }], subsets: ['latin'] },
  { family: 'Bitter', category: 'serif', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Crimson Text', category: 'serif', variants: [{ weight: 400, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Frank Ruhl Libre', category: 'serif', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Spectral', category: 'serif', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }], subsets: ['latin'] },

  // Display fonts
  { family: 'Bebas Neue', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Abril Fatface', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Righteous', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Alfa Slab One', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Lobster', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Comfortaa', category: 'display', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Archivo Black', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Staatliches', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Cinzel', category: 'display', variants: [{ weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Josefin Sans', category: 'display', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Fjalla One', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Anton', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Passion One', category: 'display', variants: [{ weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Russo One', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Monoton', category: 'display', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },

  // Handwriting fonts
  { family: 'Caveat', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Pacifico', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Dancing Script', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Great Vibes', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Satisfy', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Kalam', category: 'handwriting', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Indie Flower', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Shadows Into Light', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Sacramento', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Permanent Marker', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Amatic SC', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Patrick Hand', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Architects Daughter', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Handlee', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },
  { family: 'Kaushan Script', category: 'handwriting', variants: [{ weight: 400, style: 'normal' }], subsets: ['latin'] },

  // Monospace fonts
  { family: 'JetBrains Mono', category: 'monospace', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }], subsets: ['latin'] },
  { family: 'Fira Code', category: 'monospace', variants: [{ weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Source Code Pro', category: 'monospace', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Roboto Mono', category: 'monospace', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'IBM Plex Mono', category: 'monospace', variants: [{ weight: 100, style: 'normal' }, { weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Space Mono', category: 'monospace', variants: [{ weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Inconsolata', category: 'monospace', variants: [{ weight: 200, style: 'normal' }, { weight: 300, style: 'normal' }, { weight: 400, style: 'normal' }, { weight: 500, style: 'normal' }, { weight: 600, style: 'normal' }, { weight: 700, style: 'normal' }, { weight: 800, style: 'normal' }, { weight: 900, style: 'normal' }], subsets: ['latin'] },
  { family: 'Ubuntu Mono', category: 'monospace', variants: [{ weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Courier Prime', category: 'monospace', variants: [{ weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
  { family: 'Anonymous Pro', category: 'monospace', variants: [{ weight: 400, style: 'normal' }, { weight: 700, style: 'normal' }], subsets: ['latin'] },
]

// Font categories for filtering
export const FONT_CATEGORIES: FontCategory[] = [
  { id: 'all', label: 'All Fonts', fonts: POPULAR_FONTS.map(f => f.family) },
  { id: 'sans-serif', label: 'Sans Serif', fonts: POPULAR_FONTS.filter(f => f.category === 'sans-serif').map(f => f.family) },
  { id: 'serif', label: 'Serif', fonts: POPULAR_FONTS.filter(f => f.category === 'serif').map(f => f.family) },
  { id: 'display', label: 'Display', fonts: POPULAR_FONTS.filter(f => f.category === 'display').map(f => f.family) },
  { id: 'handwriting', label: 'Handwriting', fonts: POPULAR_FONTS.filter(f => f.category === 'handwriting').map(f => f.family) },
  { id: 'monospace', label: 'Monospace', fonts: POPULAR_FONTS.filter(f => f.category === 'monospace').map(f => f.family) },
]

// Get font metadata by family name
export function getFontMetadata(family: string): FontMetadata | undefined {
  return POPULAR_FONTS.find(f => f.family === family)
}

// Get available weights for a font
export function getFontWeights(family: string): number[] {
  const font = getFontMetadata(family)
  if (!font) return [400] // Default to regular weight

  // Get unique weights (excluding italic variants)
  const weights = font.variants
    .filter(v => v.style === 'normal')
    .map(v => v.weight)

  return [...new Set(weights)].sort((a, b) => a - b)
}

// Find nearest available weight
export function findNearestWeight(family: string, targetWeight: number): number {
  const weights = getFontWeights(family)
  if (weights.includes(targetWeight)) return targetWeight

  // Find the closest weight
  return weights.reduce((closest, weight) =>
    Math.abs(weight - targetWeight) < Math.abs(closest - targetWeight) ? weight : closest
  )
}

// Legacy font mapping for migration
export const LEGACY_FONT_MIGRATION: Record<string, string> = {
  'draw': 'Caveat',
  'sans': 'Inter',
  'serif': 'Merriweather',
  'mono': 'JetBrains Mono',
}

// Legacy size mapping for migration
export const LEGACY_SIZE_MIGRATION: Record<string, number> = {
  's': 18,
  'm': 24,
  'l': 36,
  'xl': 44,
}
