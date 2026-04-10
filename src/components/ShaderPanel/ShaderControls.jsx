/**
 * ShaderControls Component
 * Renders controls for shader uniforms (sliders for non-color types)
 * Colors are handled separately in the Fill section
 */

import React from 'react'

/**
 * Single uniform control component - new layout with label on top
 */
function UniformControl({ name, config, onChange }) {
  const { type, value, min = 0, max = 1, label } = config
  const displayLabel = label || name.replace('u_', '').replace(/_/g, ' ')

  const handleChange = (newValue) => {
    onChange(name, { ...config, value: newValue })
  }

  // Skip color types - they go to Fill section
  if (type === 'color') return null

  if (type === 'float') {
    const numValue = typeof value === 'number' ? value : parseFloat(value) || 0
    // Calculate percentage for display
    const percentage = Math.round(((numValue - min) / (max - min)) * 100)
    const step = (max - min) / 100

    return (
      <div className="shader-param-control">
        <label className="shader-param-label">{displayLabel}</label>
        <div className="shader-param-slider-row">
          <input
            type="range"
            className="shader-param-slider"
            min={min}
            max={max}
            step={step}
            value={numValue}
            onChange={(e) => handleChange(parseFloat(e.target.value))}
          />
          <span className="shader-param-value">{percentage}%</span>
        </div>
      </div>
    )
  }

  if (type === 'vec2') {
    const vec = Array.isArray(value) ? value : [0, 0]
    return (
      <div className="shader-param-control">
        <label className="shader-param-label">{displayLabel}</label>
        <div className="shader-param-vec-row">
          <input
            type="number"
            className="shader-param-vec-input"
            value={vec[0]}
            step={0.1}
            onChange={(e) => handleChange([parseFloat(e.target.value), vec[1]])}
            placeholder="X"
          />
          <input
            type="number"
            className="shader-param-vec-input"
            value={vec[1]}
            step={0.1}
            onChange={(e) => handleChange([vec[0], parseFloat(e.target.value)])}
            placeholder="Y"
          />
        </div>
      </div>
    )
  }

  if (type === 'vec3') {
    const vec = Array.isArray(value) ? value : [0, 0, 0]
    return (
      <div className="shader-param-control">
        <label className="shader-param-label">{displayLabel}</label>
        <div className="shader-param-vec-row">
          <input
            type="number"
            className="shader-param-vec-input"
            value={vec[0]}
            step={0.1}
            onChange={(e) => handleChange([parseFloat(e.target.value), vec[1], vec[2]])}
            placeholder="X"
          />
          <input
            type="number"
            className="shader-param-vec-input"
            value={vec[1]}
            step={0.1}
            onChange={(e) => handleChange([vec[0], parseFloat(e.target.value), vec[2]])}
            placeholder="Y"
          />
          <input
            type="number"
            className="shader-param-vec-input"
            value={vec[2]}
            step={0.1}
            onChange={(e) => handleChange([vec[0], vec[1], parseFloat(e.target.value)])}
            placeholder="Z"
          />
        </div>
      </div>
    )
  }

  return null
}

export function ShaderControls({ uniforms, onUniformChange }) {
  if (!uniforms || Object.keys(uniforms).length === 0) {
    return null
  }

  // Filter out color uniforms (handled in Fill section)
  const nonColorUniforms = Object.entries(uniforms).filter(
    ([_, config]) => config.type !== 'color'
  )

  if (nonColorUniforms.length === 0) {
    return null
  }

  return (
    <div className="shader-controls">
      {nonColorUniforms.map(([name, config]) => (
        <UniformControl
          key={name}
          name={name}
          config={config}
          onChange={onUniformChange}
        />
      ))}
    </div>
  )
}

export default ShaderControls
