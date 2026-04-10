/**
 * ShaderPresetModal Component
 * Floating modal for selecting shader presets (similar to ColorPicker)
 */

import React, { useMemo } from 'react'
import { SHADER_PRESETS, SHADER_CATEGORIES, getPresetsByCategory } from '../../shaders/presets'

/**
 * Generate a static preview gradient for a shader preset
 */
function getPresetPreviewStyle(preset) {
  const colors = []

  // Extract colors from preset uniforms
  for (const [key, config] of Object.entries(preset.uniforms || {})) {
    if (config.type === 'color') {
      colors.push(`#${config.value}`)
    }
  }

  // Default colors if none found
  if (colors.length === 0) {
    colors.push('#6366f1', '#ec4899')
  } else if (colors.length === 1) {
    colors.push('#ffffff')
  }

  // Create gradient based on category
  switch (preset.category) {
    case 'gradients':
      return {
        background: `linear-gradient(135deg, ${colors.join(', ')})`,
      }
    case 'fluid':
      return {
        background: `radial-gradient(circle at 30% 30%, ${colors[0]}, ${colors[1] || colors[0]})`,
      }
    case 'noise':
      // Simulated noise with multiple gradients
      return {
        background: `
          linear-gradient(45deg, ${colors[0]} 25%, transparent 25%),
          linear-gradient(-45deg, ${colors[0]} 25%, transparent 25%),
          linear-gradient(45deg, transparent 75%, ${colors[1] || colors[0]} 75%),
          linear-gradient(-45deg, transparent 75%, ${colors[1] || colors[0]} 75%)
        `,
        backgroundSize: '8px 8px',
        backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
        backgroundColor: colors[0],
      }
    default:
      return {
        background: `linear-gradient(135deg, ${colors.join(', ')})`,
      }
  }
}

/**
 * Single preset thumbnail component
 */
function PresetThumbnail({ preset, isSelected, onClick }) {
  const previewStyle = useMemo(() => getPresetPreviewStyle(preset), [preset])

  return (
    <button
      className={`shader-modal-preset ${isSelected ? 'selected' : ''}`}
      onClick={() => onClick(preset.id)}
      title={preset.name}
    >
      <div className="shader-modal-preset-preview" style={previewStyle}>
        {isSelected && (
          <div className="shader-modal-preset-check">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="white">
              <path d="M6.5 12L2 7.5L3.5 6L6.5 9L12.5 3L14 4.5L6.5 12Z" />
            </svg>
          </div>
        )}
      </div>
      <span className="shader-modal-preset-name">{preset.name}</span>
    </button>
  )
}

/**
 * ShaderPresetModal Component
 */
export function ShaderPresetModal({ selectedPreset, onSelectPreset, onClose }) {
  // Group presets by category
  const groupedPresets = useMemo(() => {
    const groups = {}
    for (const [categoryId, category] of Object.entries(SHADER_CATEGORIES)) {
      groups[categoryId] = {
        category,
        presets: getPresetsByCategory(categoryId),
      }
    }
    return groups
  }, [])

  return (
    <div className="shader-preset-modal" onClick={(e) => e.stopPropagation()}>
      <div className="shader-modal-header">
        <span>PRESETS</span>
        <button className="shader-modal-close" onClick={onClose}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>
      </div>

      <div className="shader-modal-content">
        {Object.entries(groupedPresets).map(([categoryId, { category, presets }]) => (
          <div key={categoryId} className="shader-modal-category">
            <h4 className="shader-modal-category-title">{category.label.toUpperCase()}</h4>
            <div className="shader-modal-grid">
              {presets.map((preset) => (
                <PresetThumbnail
                  key={preset.id}
                  preset={preset}
                  isSelected={selectedPreset === preset.id}
                  onClick={(presetId) => {
                    onSelectPreset(presetId)
                    onClose()
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ShaderPresetModal
