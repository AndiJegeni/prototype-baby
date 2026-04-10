/**
 * EffectItem Component
 * Single effect row with enable toggle, controls, and delete button
 */

import React, { useState } from 'react'
import { ShadowControls, BlurControls, NoiseControls } from './controls'

const EFFECT_LABELS = {
  innerShadow: 'Inner Shadow',
  dropShadow: 'Drop Shadow',
  layerBlur: 'Layer Blur',
  backgroundBlur: 'Background Blur',
  noise: 'Noise',
}

const EFFECT_ICONS = {
  innerShadow: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <rect x="2" y="2" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="4" y="4" width="6" height="6" rx="1" opacity="0.4" />
    </svg>
  ),
  dropShadow: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <rect x="1" y="1" width="9" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="4" y="4" width="9" height="9" rx="2" opacity="0.3" />
    </svg>
  ),
  layerBlur: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3" />
      <circle cx="7" cy="7" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
      <circle cx="7" cy="7" r="1" />
    </svg>
  ),
  backgroundBlur: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <rect x="2" y="2" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="4" y1="5" x2="10" y2="5" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="4" y1="7" x2="10" y2="7" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="4" y1="9" x2="10" y2="9" stroke="currentColor" strokeWidth="1" opacity="0.4" />
    </svg>
  ),
  noise: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <circle cx="3" cy="3" r="1" opacity="0.6" />
      <circle cx="7" cy="5" r="1" opacity="0.4" />
      <circle cx="11" cy="3" r="1" opacity="0.8" />
      <circle cx="5" cy="9" r="1" opacity="0.5" />
      <circle cx="9" cy="11" r="1" opacity="0.7" />
      <circle cx="3" cy="11" r="1" opacity="0.3" />
      <circle cx="11" cy="7" r="1" opacity="0.5" />
    </svg>
  ),
}

export function EffectItem({
  effect,
  index,
  onToggle,
  onUpdate,
  onDelete,
  dragHandleProps,
}) {
  const [isExpanded, setIsExpanded] = useState(true)

  const { id, type, enabled, params } = effect
  const label = EFFECT_LABELS[type] || type
  const icon = EFFECT_ICONS[type]

  const handleParamsChange = (newParams) => {
    onUpdate(id, { params: newParams })
  }

  const renderControls = () => {
    switch (type) {
      case 'innerShadow':
      case 'dropShadow':
        return (
          <ShadowControls
            params={params}
            onChange={handleParamsChange}
            type={type}
          />
        )
      case 'layerBlur':
      case 'backgroundBlur':
        return (
          <BlurControls
            params={params}
            onChange={handleParamsChange}
            type={type}
          />
        )
      case 'noise':
        return (
          <NoiseControls
            params={params}
            onChange={handleParamsChange}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className={`effect-item ${enabled ? 'enabled' : 'disabled'}`}>
      <div className="effect-header">
        {/* Drag Handle */}
        <div className="drag-handle" {...dragHandleProps}>
          <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" opacity="0.4">
            <circle cx="2" cy="2" r="1.5" />
            <circle cx="8" cy="2" r="1.5" />
            <circle cx="2" cy="7" r="1.5" />
            <circle cx="8" cy="7" r="1.5" />
            <circle cx="2" cy="12" r="1.5" />
            <circle cx="8" cy="12" r="1.5" />
          </svg>
        </div>

        {/* Enable Toggle */}
        <label className="visibility-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={() => onToggle(id)}
          />
          <span className="toggle-icon">
            {enabled ? (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                <path d="M7 3C4 3 1.5 7 1.5 7s2.5 4 5.5 4 5.5-4 5.5-4-2.5-4-5.5-4zm0 6a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" opacity="0.4">
                <path d="M7 3C4 3 1.5 7 1.5 7s2.5 4 5.5 4 5.5-4 5.5-4-2.5-4-5.5-4zm0 6a2 2 0 110-4 2 2 0 010 4z" />
                <line x1="2" y1="12" x2="12" y2="2" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            )}
          </span>
        </label>

        {/* Effect Icon & Name */}
        <div className="effect-info" onClick={() => setIsExpanded(!isExpanded)}>
          <span className="effect-icon">{icon}</span>
          <span className="effect-name">{label}</span>
        </div>

        {/* Expand/Collapse */}
        <button
          className="expand-btn"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="currentColor"
            style={{
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s',
            }}
          >
            <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="1.5" fill="none" />
          </svg>
        </button>

        {/* Delete Button */}
        <button
          className="delete-btn"
          onClick={() => onDelete(id)}
          title="Delete effect"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <path d="M3 3L9 9M9 3L3 9" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </div>

      {/* Effect Controls */}
      {isExpanded && (
        <div className="effect-controls">
          {renderControls()}
        </div>
      )}

      <style>{`
        .effect-item {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 6px;
          overflow: hidden;
        }

        .effect-item.disabled {
          opacity: 0.6;
        }

        .effect-header {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px;
          background: rgba(255, 255, 255, 0.03);
        }

        .drag-handle {
          cursor: grab;
          padding: 4px 2px;
          display: flex;
          align-items: center;
        }

        .drag-handle:active {
          cursor: grabbing;
        }

        .visibility-toggle {
          cursor: pointer;
          display: flex;
          align-items: center;
        }

        .visibility-toggle input {
          display: none;
        }

        .toggle-icon {
          display: flex;
          align-items: center;
          color: rgba(255, 255, 255, 0.8);
        }

        .effect-info {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
        }

        .effect-icon {
          display: flex;
          align-items: center;
          color: rgba(255, 255, 255, 0.6);
        }

        .effect-name {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.9);
        }

        .expand-btn,
        .delete-btn {
          background: none;
          border: none;
          padding: 4px;
          cursor: pointer;
          color: rgba(255, 255, 255, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
        }

        .expand-btn:hover,
        .delete-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.8);
        }

        .delete-btn:hover {
          color: #ef4444;
        }

        .effect-controls {
          padding: 0 12px 8px;
        }
      `}</style>
    </div>
  )
}

export default EffectItem
