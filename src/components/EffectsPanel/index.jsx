/**
 * EffectsPanel Component
 * Main panel for managing shape effects in FigmaStylePanel
 */

import React, { useState, useCallback } from 'react'
import EffectsList from './EffectsList'
import { EFFECT_DEFAULTS } from '../../shapes/customShapeTypes'
import {
  addEffect,
  updateEffect,
  removeEffect,
  toggleEffect,
  reorderEffects,
} from '../../hooks/useShapeEffects'

const EFFECT_OPTIONS = [
  { type: 'innerShadow', label: 'Inner Shadow' },
  { type: 'dropShadow', label: 'Drop Shadow' },
  { type: 'layerBlur', label: 'Layer Blur' },
  { type: 'backgroundBlur', label: 'Background Blur' },
  { type: 'noise', label: 'Noise' },
]

export function EffectsPanel({ effects = [], onChange }) {
  const [showAddMenu, setShowAddMenu] = useState(false)

  // Handle adding a new effect
  const handleAddEffect = useCallback((type) => {
    const defaults = EFFECT_DEFAULTS[type] || {}
    const newEffects = addEffect(effects, type, defaults)
    onChange(newEffects)
    setShowAddMenu(false)
  }, [effects, onChange])

  // Handle toggling effect enabled state
  const handleToggle = useCallback((id) => {
    const newEffects = toggleEffect(effects, id)
    onChange(newEffects)
  }, [effects, onChange])

  // Handle updating effect params
  const handleUpdate = useCallback((id, updates) => {
    const newEffects = updateEffect(effects, id, updates)
    onChange(newEffects)
  }, [effects, onChange])

  // Handle deleting an effect
  const handleDelete = useCallback((id) => {
    const newEffects = removeEffect(effects, id)
    onChange(newEffects)
  }, [effects, onChange])

  // Handle reordering effects
  const handleReorder = useCallback((fromIndex, toIndex) => {
    const newEffects = reorderEffects(effects, fromIndex, toIndex)
    onChange(newEffects)
  }, [effects, onChange])

  return (
    <div className="effects-panel">
      {/* Effects List */}
      <div className="effects-list-container">
        <EffectsList
          effects={effects}
          onToggle={handleToggle}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onReorder={handleReorder}
        />
      </div>

      {/* Add Effect Button */}
      <div className="add-effect-container">
        <button
          className="add-effect-btn"
          onClick={() => setShowAddMenu(!showAddMenu)}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>Add Effect</span>
        </button>

        {showAddMenu && (
          <>
            <div
              className="add-menu-backdrop"
              onClick={() => setShowAddMenu(false)}
            />
            <div className="add-effect-menu">
              {EFFECT_OPTIONS.map((option) => (
                <button
                  key={option.type}
                  className="effect-option"
                  onClick={() => handleAddEffect(option.type)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Help Text */}
      {effects.length === 0 && (
        <div className="effects-help">
          <p>Effects are applied in order from top to bottom.</p>
          <p>Drag to reorder, toggle visibility, or delete effects.</p>
        </div>
      )}

      <style>{`
        .effects-panel {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 12px;
        }

        .effects-list-container {
          min-height: 60px;
        }

        .add-effect-container {
          position: relative;
        }

        .add-effect-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          width: 100%;
          padding: 10px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px dashed rgba(255, 255, 255, 0.2);
          border-radius: 6px;
          color: rgba(255, 255, 255, 0.8);
          font-size: 12px;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
        }

        .add-effect-btn:hover {
          background: rgba(255, 255, 255, 0.12);
          border-color: rgba(255, 255, 255, 0.3);
        }

        .add-menu-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 999;
        }

        .add-effect-menu {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          margin-top: 4px;
          background: #1e1e2e;
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 6px;
          overflow: hidden;
          z-index: 1000;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .effect-option {
          display: block;
          width: 100%;
          padding: 10px 12px;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.9);
          font-size: 12px;
          text-align: left;
          cursor: pointer;
          transition: background 0.15s;
        }

        .effect-option:hover {
          background: rgba(99, 102, 241, 0.2);
        }

        .effect-option:not(:last-child) {
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }

        .effects-help {
          padding: 12px;
          background: rgba(255, 255, 255, 0.03);
          border-radius: 6px;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.5);
        }

        .effects-help p {
          margin: 0 0 4px 0;
        }

        .effects-help p:last-child {
          margin-bottom: 0;
        }
      `}</style>
    </div>
  )
}

export default EffectsPanel
