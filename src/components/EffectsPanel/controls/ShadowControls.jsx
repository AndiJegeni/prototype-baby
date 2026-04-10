/**
 * ShadowControls Component
 * Controls for inner shadow and drop shadow effects
 */

import React from 'react'

export function ShadowControls({ params, onChange, type }) {
  const {
    color = '000000',
    blur = 10,
    offsetX = 0,
    offsetY = 4,
    spread = 0,
    opacity = 50,
  } = params

  const handleChange = (key, value) => {
    onChange({ ...params, [key]: value })
  }

  return (
    <div className="shadow-controls">
      {/* Color */}
      <div className="control-row">
        <label>Color</label>
        <div className="color-input">
          <input
            type="color"
            value={`#${color}`}
            onChange={(e) => handleChange('color', e.target.value.slice(1))}
          />
          <span>#{color}</span>
        </div>
      </div>

      {/* Opacity */}
      <div className="control-row">
        <label>Opacity</label>
        <div className="slider-input">
          <input
            type="range"
            min="0"
            max="100"
            value={opacity}
            onChange={(e) => handleChange('opacity', parseInt(e.target.value))}
          />
          <span>{opacity}%</span>
        </div>
      </div>

      {/* Blur */}
      <div className="control-row">
        <label>Blur</label>
        <div className="slider-input">
          <input
            type="range"
            min="0"
            max="50"
            value={blur}
            onChange={(e) => handleChange('blur', parseInt(e.target.value))}
          />
          <span>{blur}px</span>
        </div>
      </div>

      {/* Offset X/Y */}
      <div className="control-row">
        <label>Offset X</label>
        <div className="slider-input">
          <input
            type="range"
            min="-50"
            max="50"
            value={offsetX}
            onChange={(e) => handleChange('offsetX', parseInt(e.target.value))}
          />
          <span>{offsetX}px</span>
        </div>
      </div>

      <div className="control-row">
        <label>Offset Y</label>
        <div className="slider-input">
          <input
            type="range"
            min="-50"
            max="50"
            value={offsetY}
            onChange={(e) => handleChange('offsetY', parseInt(e.target.value))}
          />
          <span>{offsetY}px</span>
        </div>
      </div>

      {/* Spread (only for drop shadow in CSS) */}
      {type === 'dropShadow' && (
        <div className="control-row">
          <label>Spread</label>
          <div className="slider-input">
            <input
              type="range"
              min="-20"
              max="20"
              value={spread}
              onChange={(e) => handleChange('spread', parseInt(e.target.value))}
            />
            <span>{spread}px</span>
          </div>
        </div>
      )}

      <style>{`
        .shadow-controls {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 8px 0;
        }

        .control-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .control-row label {
          width: 60px;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.6);
        }

        .color-input {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
        }

        .color-input input[type="color"] {
          width: 28px;
          height: 20px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 4px;
          background: transparent;
          cursor: pointer;
        }

        .color-input span {
          font-size: 11px;
          color: rgba(255, 255, 255, 0.6);
          font-family: monospace;
        }

        .slider-input {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
        }

        .slider-input input[type="range"] {
          flex: 1;
          height: 4px;
          -webkit-appearance: none;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 2px;
          outline: none;
        }

        .slider-input input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: white;
          cursor: pointer;
        }

        .slider-input span {
          font-size: 10px;
          color: rgba(255, 255, 255, 0.7);
          min-width: 36px;
          text-align: right;
        }
      `}</style>
    </div>
  )
}

export default ShadowControls
