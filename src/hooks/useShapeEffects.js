/**
 * useShapeEffects Hook
 * Computes CSS filter strings and styles from effect configurations
 */

import { useMemo } from 'react'

/**
 * Convert hex color to rgba
 */
function hexToRgba(hex, alpha) {
  const cleanHex = hex.replace('#', '')
  const bigint = parseInt(cleanHex, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * Generate CSS filter string from effects
 * Handles: dropShadow, layerBlur
 */
export function getCSSFilters(effects) {
  if (!effects || effects.length === 0) {
    return ''
  }

  const filters = []

  for (const effect of effects) {
    if (!effect.enabled) continue

    switch (effect.type) {
      case 'dropShadow': {
        const { color, blur, offsetX, offsetY, opacity } = effect.params
        const hexColor = (color || '000000').startsWith('#') ? color : `#${color || '000000'}`
        const alpha = (opacity || 50) / 100
        const rgba = hexToRgba(hexColor, alpha)
        filters.push(`drop-shadow(${offsetX || 0}px ${offsetY || 4}px ${blur || 10}px ${rgba})`)
        break
      }

      case 'layerBlur': {
        const { radius } = effect.params
        filters.push(`blur(${radius || 10}px)`)
        break
      }
    }
  }

  return filters.join(' ')
}

/**
 * Generate backdrop filter styles for background blur effect
 */
export function getBackdropBlurStyles(effects, width, height, clipPath) {
  if (!effects || effects.length === 0) {
    return null
  }

  const backgroundBlur = effects.find(e => e.enabled && e.type === 'backgroundBlur')
  if (!backgroundBlur) {
    return null
  }

  const { radius, saturation } = backgroundBlur.params

  return {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    clipPath: clipPath,
    WebkitClipPath: clipPath,
    backdropFilter: `blur(${radius || 10}px) saturate(${saturation || 100}%)`,
    WebkitBackdropFilter: `blur(${radius || 10}px) saturate(${saturation || 100}%)`,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    pointerEvents: 'none',
  }
}

/**
 * Check if effects include SVG filter effects
 */
export function hasSVGFilterEffects(effects) {
  if (!effects || effects.length === 0) {
    return false
  }

  return effects.some(e =>
    e.enabled && (e.type === 'innerShadow' || e.type === 'noise')
  )
}

/**
 * Hook for computing all effect-related styles
 */
export function useShapeEffects(effects, width, height, clipPath) {
  return useMemo(() => {
    // CSS filters (drop shadow, layer blur)
    const cssFilters = getCSSFilters(effects)

    // Backdrop blur styles
    const backdropStyles = getBackdropBlurStyles(effects, width, height, clipPath)

    // Check for SVG filter effects
    const needsSVGFilters = hasSVGFilterEffects(effects)

    return {
      cssFilters,
      backdropStyles,
      needsSVGFilters,
    }
  }, [effects, width, height, clipPath])
}

/**
 * Reorder effects by moving an effect from one index to another
 */
export function reorderEffects(effects, fromIndex, toIndex) {
  const result = Array.from(effects)
  const [removed] = result.splice(fromIndex, 1)
  result.splice(toIndex, 0, removed)
  return result
}

/**
 * Add a new effect
 */
export function addEffect(effects, type, defaults) {
  return [
    ...effects,
    {
      id: `effect-${Date.now()}`,
      type,
      enabled: true,
      params: { ...defaults },
    },
  ]
}

/**
 * Update an effect
 */
export function updateEffect(effects, id, updates) {
  return effects.map(effect =>
    effect.id === id ? { ...effect, ...updates } : effect
  )
}

/**
 * Remove an effect
 */
export function removeEffect(effects, id) {
  return effects.filter(effect => effect.id !== id)
}

/**
 * Toggle effect enabled state
 */
export function toggleEffect(effects, id) {
  return effects.map(effect =>
    effect.id === id ? { ...effect, enabled: !effect.enabled } : effect
  )
}

export default useShapeEffects
