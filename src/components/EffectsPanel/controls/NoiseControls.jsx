/**
 * NoiseControls Component
 * Controls for noise/grain effect
 */

import React from 'react'

export function NoiseControls({ params, onChange }) {
  const {
    amount = 20,
    scale = 1,
    monochrome = true,
  } = params

  const handleChange = (key, value) => {
    onChange({ ...params, [key]: value })
  }

  return (
    <div className="noise-controls">
      {/* Amount */}
      <div className="control-row">
        <label>Amount</label>
        <div className="slider-input">
          <input
            type="range"
            min="0"
            max="100"
            value={amount}
            onChange={(e) => handleChange('amount', parseInt(e.target.value))}
          />
          <span>{amount}%</span>
        </div>
      </div>

      {/* Scale */}
      <div className="control-row">
        <label>Scale</label>
        <div className="slider-input">
          <input
            type="range"
            min="0.1"
            max="5"
            step="0.1"
            value={scale}
            onChange={(e) => handleChange('scale', parseFloat(e.target.value))}
          />
          <span>{scale.toFixed(1)}x</span>
        </div>
      </div>

      {/* Monochrome Toggle */}
      <div className="control-row">
        <label>Monochrome</label>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={monochrome}
            onChange={(e) => handleChange('monochrome', e.target.checked)}
          />
          <span className="toggle-slider"></span>
        </label>
      </div>

      <style>{`
        .noise-controls {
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
          width: 80px;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.6);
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

        .toggle-switch {
          position: relative;
          display: inline-block;
          width: 32px;
          height: 18px;
          cursor: pointer;
        }

        .toggle-switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }

        .toggle-slider {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 9px;
          transition: background 0.2s;
        }

        .toggle-slider::before {
          content: '';
          position: absolute;
          height: 14px;
          width: 14px;
          left: 2px;
          bottom: 2px;
          background: white;
          border-radius: 50%;
          transition: transform 0.2s;
        }

        .toggle-switch input:checked + .toggle-slider {
          background: rgba(99, 102, 241, 0.6);
        }

        .toggle-switch input:checked + .toggle-slider::before {
          transform: translateX(14px);
        }
      `}</style>
    </div>
  )
}

export default NoiseControls
