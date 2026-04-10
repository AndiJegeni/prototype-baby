/**
 * ShaderPanel Component
 * Simplified panel for shader configuration - just parameters
 * Colors are handled in the Fill section of FigmaStylePanel
 * Code editor is opened via icon in FigmaStylePanel
 */

import React, { useCallback } from 'react'
import ShaderControls from './ShaderControls'

export function ShaderPanel({ shaderConfig, onChange }) {
  const selectedPreset = shaderConfig?.preset ?? null
  const uniforms = shaderConfig?.uniforms ?? {}

  // Handle uniform change
  const handleUniformChange = useCallback((name, config) => {
    onChange({
      ...shaderConfig,
      uniforms: {
        ...uniforms,
        [name]: config,
      },
    })
  }, [shaderConfig, uniforms, onChange])

  // Only render if there are non-color uniforms to show
  const hasNonColorUniforms = Object.entries(uniforms).some(
    ([_, config]) => config.type !== 'color'
  )

  if (!selectedPreset || !hasNonColorUniforms) {
    return null
  }

  return (
    <div className="shader-panel-simplified">
      <ShaderControls
        uniforms={uniforms}
        onUniformChange={handleUniformChange}
      />

      <style>{`
        .shader-panel-simplified {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 0;
        }
      `}</style>
    </div>
  )
}

export default ShaderPanel
