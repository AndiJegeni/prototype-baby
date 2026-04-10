/**
 * ShaderCanvas Component
 * WebGL canvas for rendering shaders inside shapes with clipping
 */

import React, { useMemo } from 'react'
import { useShaderRenderer } from './useShaderRenderer'

/**
 * Generate clip-path CSS for different shape types
 * @param {string} shapeType - 'rectangle', 'circle', 'triangle', 'polygon'
 * @param {number} width - Shape width
 * @param {number} height - Shape height
 * @param {Object} options - Additional options (cornerRadius, sides, points)
 * @returns {Object} { clipPath, clipPathId, svgClipDef }
 */
export function getShapeClipPath(shapeType, width, height, options = {}) {
  const { cornerRadius = 0, sides = 6, strokeWeight = 0 } = options

  switch (shapeType) {
    case 'rectangle': {
      if (cornerRadius > 0) {
        // Use inset with rounded corners
        return {
          clipPath: `inset(0 round ${cornerRadius}px)`,
          clipPathId: null,
          svgClipDef: null,
        }
      }
      return {
        clipPath: 'inset(0)',
        clipPathId: null,
        svgClipDef: null,
      }
    }

    case 'circle': {
      // Ellipse clip for circles
      return {
        clipPath: `ellipse(50% 50% at 50% 50%)`,
        clipPathId: null,
        svgClipDef: null,
      }
    }

    case 'triangle': {
      // Triangle as polygon points
      const inset = strokeWeight / 2
      const topX = width / 2
      const topY = inset
      const bottomLeftX = inset
      const bottomLeftY = height - inset
      const bottomRightX = width - inset
      const bottomRightY = height - inset

      // Convert to percentages
      const p1 = `${(topX / width) * 100}% ${(topY / height) * 100}%`
      const p2 = `${(bottomLeftX / width) * 100}% ${(bottomLeftY / height) * 100}%`
      const p3 = `${(bottomRightX / width) * 100}% ${(bottomRightY / height) * 100}%`

      return {
        clipPath: `polygon(${p1}, ${p2}, ${p3})`,
        clipPathId: null,
        svgClipDef: null,
      }
    }

    case 'polygon': {
      // Generate polygon points
      const inset = strokeWeight / 2
      const cx = width / 2
      const cy = height / 2
      const rx = (width - inset * 2) / 2
      const ry = (height - inset * 2) / 2

      const points = []
      for (let i = 0; i < sides; i++) {
        const angle = (Math.PI * 2 * i) / sides - Math.PI / 2
        const px = cx + rx * Math.cos(angle)
        const py = cy + ry * Math.sin(angle)
        points.push(`${(px / width) * 100}% ${(py / height) * 100}%`)
      }

      return {
        clipPath: `polygon(${points.join(', ')})`,
        clipPathId: null,
        svgClipDef: null,
      }
    }

    default:
      return {
        clipPath: 'none',
        clipPathId: null,
        svgClipDef: null,
      }
  }
}

/**
 * ShaderCanvas Component
 * Renders a WebGL shader clipped to a shape boundary
 */
export function ShaderCanvas({
  shapeId,
  shapeType,
  width,
  height,
  shaderConfig,
  cornerRadius = 0,
  sides = 6,
  strokeWeight = 0,
  style = {},
}) {
  // Get clip path for the shape
  const clipInfo = useMemo(() => {
    return getShapeClipPath(shapeType, width, height, {
      cornerRadius,
      sides,
      strokeWeight,
    })
  }, [shapeType, width, height, cornerRadius, sides, strokeWeight])

  // Use shader renderer hook
  const { canvasRef, error } = useShaderRenderer({
    shapeId,
    shaderConfig,
    width,
    height,
  })

  // Don't render if shader is disabled or has error
  if (!shaderConfig?.enabled) {
    return null
  }

  return (
    <>
      {/* SVG clipPath definition for complex shapes */}
      {clipInfo.svgClipDef && (
        <svg
          style={{
            position: 'absolute',
            width: 0,
            height: 0,
            overflow: 'hidden',
          }}
        >
          <defs>{clipInfo.svgClipDef}</defs>
        </svg>
      )}

      {/* WebGL Canvas */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          clipPath: clipInfo.clipPath,
          WebkitClipPath: clipInfo.clipPath,
          pointerEvents: 'none',
          ...style,
        }}
      />

      {/* Error display (dev only) */}
      {error && process.env.NODE_ENV === 'development' && (
        <div
          style={{
            position: 'absolute',
            top: 4,
            left: 4,
            right: 4,
            fontSize: 10,
            color: '#ff4444',
            backgroundColor: 'rgba(0,0,0,0.8)',
            padding: 4,
            borderRadius: 4,
            pointerEvents: 'none',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          Shader error: {error}
        </div>
      )}
    </>
  )
}

export default ShaderCanvas
