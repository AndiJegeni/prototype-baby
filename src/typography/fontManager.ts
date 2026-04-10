// Font loading and management for Google Fonts
// Handles on-demand font loading with CSS injection and Font Loading API

import { POPULAR_FONTS, getFontMetadata } from './fontRegistry'

// Track loaded fonts to avoid duplicate loading
const loadedFonts = new Set<string>()
const loadingFonts = new Map<string, Promise<void>>()

// Generate Google Fonts URL for a font family with specific weights
function getGoogleFontsUrl(family: string, weights?: number[]): string {
  const encodedFamily = family.replace(/ /g, '+')

  if (weights && weights.length > 0) {
    // Load specific weights
    const weightStr = weights.sort((a, b) => a - b).join(';')
    return `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@${weightStr}&display=swap`
  }

  // Load all available weights for this font
  const metadata = getFontMetadata(family)
  if (metadata) {
    const availableWeights = [...new Set(
      metadata.variants
        .filter(v => v.style === 'normal')
        .map(v => v.weight)
    )].sort((a, b) => a - b)

    const weightStr = availableWeights.join(';')
    return `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@${weightStr}&display=swap`
  }

  // Fallback: load default weights
  return `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@400;700&display=swap`
}

// Create a unique ID for the font stylesheet link
function getFontStyleId(family: string): string {
  return `google-font-${family.replace(/\s+/g, '-').toLowerCase()}`
}

// Load a font via CSS link injection
export async function loadFont(family: string, weights?: number[]): Promise<void> {
  // Skip if already loaded
  if (loadedFonts.has(family)) {
    return
  }

  // Return existing promise if loading
  if (loadingFonts.has(family)) {
    return loadingFonts.get(family)
  }

  // Check if link already exists (e.g., from previous session)
  const existingLink = document.getElementById(getFontStyleId(family))
  if (existingLink) {
    loadedFonts.add(family)
    return
  }

  const loadPromise = new Promise<void>((resolve, reject) => {
    const link = document.createElement('link')
    link.id = getFontStyleId(family)
    link.rel = 'stylesheet'
    link.href = getGoogleFontsUrl(family, weights)

    link.onload = async () => {
      // Use Font Loading API to wait for font to be ready
      try {
        if (document.fonts) {
          await document.fonts.load(`16px "${family}"`)
        }
        loadedFonts.add(family)
        loadingFonts.delete(family)
        resolve()
      } catch {
        // Font loaded via CSS, mark as loaded even if Font API fails
        loadedFonts.add(family)
        loadingFonts.delete(family)
        resolve()
      }
    }

    link.onerror = () => {
      loadingFonts.delete(family)
      reject(new Error(`Failed to load font: ${family}`))
    }

    document.head.appendChild(link)
  })

  loadingFonts.set(family, loadPromise)
  return loadPromise
}

// Load multiple fonts at once
export async function loadFonts(families: string[]): Promise<void> {
  await Promise.all(families.map(family => loadFont(family)))
}

// Check if a font is loaded
export function isFontLoaded(family: string): boolean {
  return loadedFonts.has(family)
}

// Check if a font is currently loading
export function isFontLoading(family: string): boolean {
  return loadingFonts.has(family)
}

// Get all loaded fonts
export function getLoadedFonts(): string[] {
  return Array.from(loadedFonts)
}

// Preload common fonts (called on app init)
export async function preloadCommonFonts(): Promise<void> {
  const commonFonts = ['Inter', 'Roboto', 'Open Sans', 'Merriweather', 'JetBrains Mono']
  await loadFonts(commonFonts)
}

// Generate CSS link tag HTML for iframe injection
export function generateFontLinkTag(family: string, weights?: number[]): string {
  const url = getGoogleFontsUrl(family, weights)
  return `<link rel="stylesheet" href="${url}">`
}

// Generate CSS @import statement
export function generateFontImport(family: string, weights?: number[]): string {
  const url = getGoogleFontsUrl(family, weights)
  return `@import url('${url}');`
}

// Get CSS font-family value with fallbacks
export function getFontFamilyCSS(family: string): string {
  const metadata = getFontMetadata(family)
  const fallback = metadata?.category === 'monospace'
    ? 'monospace'
    : metadata?.category === 'serif'
    ? 'serif'
    : 'sans-serif'

  return `"${family}", ${fallback}`
}

// Font manager singleton for tracking state
export const fontManager = {
  loadFont,
  loadFonts,
  isFontLoaded,
  isFontLoading,
  getLoadedFonts,
  preloadCommonFonts,
  generateFontLinkTag,
  generateFontImport,
  getFontFamilyCSS,
}

export default fontManager
