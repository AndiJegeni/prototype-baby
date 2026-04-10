/**
 * BlurControls Component
 * Controls for layer blur and background blur effects
 */

import React from 'react'

export function BlurControls({ params, onChange, type }) {
  const {
    radius = 10,
    saturation = 100,
  } = params

  const handleChange = (key, value) => {
    onChange({ ...params, [key]: value })
  }

  return (
    <div className="blur-controls">
      {/* Blur Radius */}
      <div className="control-row">
        <label>Radius</label>
        <div className="slider-input">
          <input
            type="range"
            min="0"
            max="50"
            value={radius}
            onChange={(e) => handleChange('radius', parseInt(e.target.value))}
          />
          <span>{radius}px</span>
        </div>
      </div>

      {/* Saturation (only for background blur) */}
      {type === 'backgroundBlur' && (
        <div className="control-row">
          <label>Saturation</label>
          <div className="slider-input">
            <input
              type="range"
              min="0"
              max="200"
              value={saturation}
              onChange={(e) => handleChange('saturation', parseInt(e.target.value))}
            />
            <span>{saturation}%</span>
          </div>
        </div>
      )}

      {type === 'backgroundBlur' && (
        <div className="blur-note">
          Frosted glass effect - blurs content behind the shape
        </div>
      )}

      <style>{`
        .blur-controls {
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
          width: 70px;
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
          min-width: 40px;
          text-align: right;
        }

        .blur-note {
          font-size: 10px;
          color: rgba(255, 255, 255, 0.5);
          font-style: italic;
          padding-top: 4px;
        }
      `}</style>
    </div>
  )
}

export default BlurControls
