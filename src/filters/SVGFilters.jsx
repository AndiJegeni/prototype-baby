/**
 * SVGFilters Component
 * SVG filter definitions for inner shadow and noise effects
 */

import React from 'react'

/**
 * Generate a unique filter ID
 */
export function generateFilterId(shapeId, effectType) {
  return `${effectType}-${shapeId}`
}

/**
 * Inner Shadow SVG Filter
 * Creates an inset shadow effect using feOffset and feComposite
 */
export function InnerShadowFilter({ id, color, blur, offsetX, offsetY, spread, opacity }) {
  const hexColor = color.startsWith('#') ? color : `#${color}`
  const alpha = (opacity || 50) / 100

  return (
    <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
      {/* Create the shadow shape */}
      <feComponentTransfer in="SourceAlpha" result="hardAlpha">
        <feFuncA type="table" tableValues="1 1" />
      </feComponentTransfer>

      {/* Offset the shadow */}
      <feOffset dx={offsetX || 0} dy={offsetY || 4} in="hardAlpha" result="offsetShadow" />

      {/* Blur the shadow */}
      <feGaussianBlur in="offsetShadow" stdDeviation={blur || 4} result="blurredShadow" />

      {/* Create inverted shape for inner shadow */}
      <feComposite in="blurredShadow" in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" result="innerShadow" />

      {/* Colorize the shadow */}
      <feFlood floodColor={hexColor} floodOpacity={alpha} result="shadowColor" />
      <feComposite in="shadowColor" in2="innerShadow" operator="in" result="coloredShadow" />

      {/* Merge with original */}
      <feMerge>
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="coloredShadow" />
      </feMerge>
    </filter>
  )
}

/**
 * Noise SVG Filter
 * Adds procedural noise/grain to shapes
 */
export function NoiseFilter({ id, amount, scale, monochrome }) {
  const baseFrequency = (scale || 1) * 0.5
  const intensity = (amount || 20) / 100

  return (
    <filter id={id} x="0%" y="0%" width="100%" height="100%">
      {/* Generate noise */}
      <feTurbulence
        type="fractalNoise"
        baseFrequency={baseFrequency}
        numOctaves="4"
        seed="0"
        stitchTiles="stitch"
        result="noise"
      />

      {/* Convert to grayscale if monochrome */}
      {monochrome ? (
        <feColorMatrix
          in="noise"
          type="saturate"
          values="0"
          result="grayNoise"
        />
      ) : null}

      {/* Blend noise with source */}
      <feBlend
        in="SourceGraphic"
        in2={monochrome ? 'grayNoise' : 'noise'}
        mode="overlay"
        result="blended"
      />

      {/* Control intensity */}
      <feComponentTransfer in="blended" result="adjusted">
        <feFuncR type="linear" slope={1} intercept={0} />
        <feFuncG type="linear" slope={1} intercept={0} />
        <feFuncB type="linear" slope={1} intercept={0} />
      </feComponentTransfer>

      {/* Mix with original based on amount */}
      <feBlend in="SourceGraphic" in2="adjusted" mode="normal" result="final" />
    </filter>
  )
}

/**
 * Combined filter for multiple effects
 */
export function CombinedFilter({ id, effects }) {
  if (!effects || effects.length === 0) {
    return null
  }

  // Build filter operations
  const operations = []
  let lastResult = 'SourceGraphic'

  effects.forEach((effect, index) => {
    if (!effect.enabled) return

    const resultId = `effect-${index}`

    switch (effect.type) {
      case 'innerShadow': {
        const { color, blur, offsetX, offsetY, opacity } = effect.params
        const hexColor = (color || '000000').startsWith('#') ? color : `#${color || '000000'}`
        const alpha = (opacity || 50) / 100

        operations.push(
          <React.Fragment key={`inner-${index}`}>
            <feOffset dx={offsetX || 0} dy={offsetY || 4} in={lastResult} result={`${resultId}-offset`} />
            <feGaussianBlur in={`${resultId}-offset`} stdDeviation={blur || 4} result={`${resultId}-blur`} />
            <feComposite in={`${resultId}-blur`} in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result={`${resultId}-inner`} />
            <feFlood floodColor={hexColor} floodOpacity={alpha} result={`${resultId}-color`} />
            <feComposite in={`${resultId}-color`} in2={`${resultId}-inner`} operator="in" result={`${resultId}-shadow`} />
            <feMerge result={resultId}>
              <feMergeNode in={lastResult} />
              <feMergeNode in={`${resultId}-shadow`} />
            </feMerge>
          </React.Fragment>
        )
        lastResult = resultId
        break
      }

      case 'noise': {
        const { amount, scale, monochrome } = effect.params
        const baseFrequency = (scale || 1) * 0.5

        operations.push(
          <React.Fragment key={`noise-${index}`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency={baseFrequency}
              numOctaves="4"
              seed="0"
              stitchTiles="stitch"
              result={`${resultId}-noise`}
            />
            {monochrome && (
              <feColorMatrix
                in={`${resultId}-noise`}
                type="saturate"
                values="0"
                result={`${resultId}-gray`}
              />
            )}
            <feBlend
              in={lastResult}
              in2={monochrome ? `${resultId}-gray` : `${resultId}-noise`}
              mode="overlay"
              result={resultId}
            />
          </React.Fragment>
        )
        lastResult = resultId
        break
      }
    }
  })

  if (operations.length === 0) {
    return null
  }

  return (
    <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
      {operations}
    </filter>
  )
}

/**
 * SVGFilterDefs Component
 * Renders all necessary filter definitions for a shape
 */
export function SVGFilterDefs({ shapeId, effects }) {
  if (!effects || effects.length === 0) {
    return null
  }

  // Separate effects that use SVG filters
  const svgEffects = effects.filter(e =>
    e.enabled && (e.type === 'innerShadow' || e.type === 'noise')
  )

  if (svgEffects.length === 0) {
    return null
  }

  const combinedId = `combined-filter-${shapeId}`

  return (
    <defs>
      <CombinedFilter id={combinedId} effects={svgEffects} />
    </defs>
  )
}

/**
 * Get the filter reference string for a shape
 */
export function getFilterReference(shapeId, effects) {
  if (!effects || effects.length === 0) {
    return null
  }

  const hasSvgEffects = effects.some(e =>
    e.enabled && (e.type === 'innerShadow' || e.type === 'noise')
  )

  if (!hasSvgEffects) {
    return null
  }

  return `url(#combined-filter-${shapeId})`
}

export default SVGFilterDefs
