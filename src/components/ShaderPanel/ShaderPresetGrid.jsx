/**
 * ShaderPresetGrid Component
 * Grid of shader preset thumbnails for selection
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
      className={`preset-thumbnail ${isSelected ? 'selected' : ''}`}
      onClick={() => onClick(preset.id)}
      title={preset.name}
    >
      <div className="preset-preview" style={previewStyle}>
        {isSelected && (
          <div className="selected-indicator">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="white">
              <path d="M6.5 12L2 7.5L3.5 6L6.5 9L12.5 3L14 4.5L6.5 12Z" />
            </svg>
          </div>
        )}
      </div>
      <span className="preset-name">{preset.name}</span>
    </button>
  )
}

/**
 * Category section with presets
 */
function CategorySection({ categoryId, category, presets, selectedPreset, onSelect }) {
  return (
    <div className="category-section">
      <h4 className="category-title">{category.label}</h4>
      <div className="presets-grid">
        {presets.map((preset) => (
          <PresetThumbnail
            key={preset.id}
            preset={preset}
            isSelected={selectedPreset === preset.id}
            onClick={onSelect}
          />
        ))}
      </div>
    </div>
  )
}

export function ShaderPresetGrid({ selectedPreset, onSelectPreset }) {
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
    <div className="shader-preset-grid">
      {Object.entries(groupedPresets).map(([categoryId, { category, presets }]) => (
        <CategorySection
          key={categoryId}
          categoryId={categoryId}
          category={category}
          presets={presets}
          selectedPreset={selectedPreset}
          onSelect={onSelectPreset}
        />
      ))}

      <style>{`
        .shader-preset-grid {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .category-section {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .category-title {
          font-size: 11px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.6);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin: 0;
        }

        .presets-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }

        .preset-thumbnail {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 0;
          border: none;
          background: none;
          cursor: pointer;
          border-radius: 6px;
          transition: transform 0.15s;
        }

        .preset-thumbnail:hover {
          transform: scale(1.05);
        }

        .preset-preview {
          width: 100%;
          aspect-ratio: 1;
          border-radius: 6px;
          border: 2px solid transparent;
          position: relative;
          overflow: hidden;
        }

        .preset-thumbnail.selected .preset-preview {
          border-color: #6366f1;
        }

        .selected-indicator {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: rgba(99, 102, 241, 0.9);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .preset-name {
          font-size: 10px;
          color: rgba(255, 255, 255, 0.7);
          text-align: center;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .preset-thumbnail.selected .preset-name {
          color: white;
        }
      `}</style>
    </div>
  )
}

export default ShaderPresetGrid
