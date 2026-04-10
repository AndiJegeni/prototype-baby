/**
 * ShaderCodeEditor Component
 * Simple GLSL code editor for custom shaders
 */

import React, { useState, useCallback } from 'react'
import { validateShaderSource } from '../../webgl/ShaderCompiler'

const EDITOR_PLACEHOLDER = `// Custom Fragment Shader
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;

  // Your shader code here
  vec3 color = vec3(uv.x, uv.y, sin(u_time) * 0.5 + 0.5);

  gl_FragColor = vec4(color, 1.0);
}
`

export function ShaderCodeEditor({ customGLSL, onCodeChange, alwaysExpanded = false }) {
  const [isExpanded, setIsExpanded] = useState(alwaysExpanded)
  const [localCode, setLocalCode] = useState(customGLSL?.fragmentShader || '')
  const [errors, setErrors] = useState([])

  const handleCodeChange = useCallback((e) => {
    const code = e.target.value
    setLocalCode(code)

    // Validate on change
    const validation = validateShaderSource(code, 'fragment')
    setErrors(validation.errors)
  }, [])

  const handleApply = useCallback(() => {
    if (errors.length > 0) return

    onCodeChange({
      fragmentShader: localCode,
    })
  }, [localCode, errors, onCodeChange])

  const handleReset = useCallback(() => {
    setLocalCode('')
    setErrors([])
    onCodeChange(null)
  }, [onCodeChange])

  const handleUseTemplate = useCallback(() => {
    setLocalCode(EDITOR_PLACEHOLDER)
    setErrors([])
  }, [])

  return (
    <div className="shader-code-editor">
      <button
        className="toggle-editor-btn"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <span>Custom GLSL</span>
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
          <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="2" fill="none" />
        </svg>
      </button>

      {(alwaysExpanded || isExpanded) && (
        <div className="editor-container">
          <div className="editor-toolbar">
            <button
              className="toolbar-btn"
              onClick={handleUseTemplate}
              title="Use template"
            >
              Template
            </button>
            <button
              className="toolbar-btn"
              onClick={handleReset}
              title="Clear custom code"
            >
              Reset
            </button>
            <button
              className="toolbar-btn primary"
              onClick={handleApply}
              disabled={errors.length > 0}
              title="Apply shader"
            >
              Apply
            </button>
          </div>

          <textarea
            className="code-textarea"
            value={localCode}
            onChange={handleCodeChange}
            placeholder={EDITOR_PLACEHOLDER}
            spellCheck={false}
          />

          {errors.length > 0 && (
            <div className="error-list">
              {errors.map((error, i) => (
                <div key={i} className="error-item">
                  {error}
                </div>
              ))}
            </div>
          )}

          <div className="editor-help">
            <p>Available uniforms:</p>
            <ul>
              <li><code>u_time</code> - Animation time in seconds</li>
              <li><code>u_resolution</code> - Canvas size (vec2)</li>
              <li>Custom uniforms defined in your shader</li>
            </ul>
          </div>
        </div>
      )}

      <style>{`
        .shader-code-editor {
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          padding-top: 8px;
        }

        .toggle-editor-btn {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          padding: 8px 0;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.8);
          font-size: 12px;
          cursor: pointer;
          text-align: left;
        }

        .toggle-editor-btn:hover {
          color: white;
        }

        .editor-container {
          margin-top: 8px;
        }

        .editor-toolbar {
          display: flex;
          gap: 8px;
          margin-bottom: 8px;
        }

        .toolbar-btn {
          padding: 4px 8px;
          font-size: 11px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 4px;
          color: rgba(255, 255, 255, 0.8);
          cursor: pointer;
          transition: background 0.15s;
        }

        .toolbar-btn:hover:not(:disabled) {
          background: rgba(255, 255, 255, 0.2);
        }

        .toolbar-btn.primary {
          background: rgba(99, 102, 241, 0.3);
          border-color: rgba(99, 102, 241, 0.5);
        }

        .toolbar-btn.primary:hover:not(:disabled) {
          background: rgba(99, 102, 241, 0.5);
        }

        .toolbar-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .code-textarea {
          width: 100%;
          height: 200px;
          padding: 8px;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 11px;
          line-height: 1.5;
          background: rgba(0, 0, 0, 0.3);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 4px;
          color: #e2e8f0;
          resize: vertical;
          outline: none;
          tab-size: 2;
        }

        .code-textarea:focus {
          border-color: rgba(99, 102, 241, 0.5);
        }

        .code-textarea::placeholder {
          color: rgba(255, 255, 255, 0.3);
        }

        .error-list {
          margin-top: 8px;
          padding: 8px;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 4px;
        }

        .error-item {
          font-size: 11px;
          color: #ef4444;
          padding: 2px 0;
        }

        .editor-help {
          margin-top: 12px;
          padding: 8px;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 4px;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.6);
        }

        .editor-help p {
          margin: 0 0 4px 0;
          color: rgba(255, 255, 255, 0.8);
        }

        .editor-help ul {
          margin: 0;
          padding-left: 16px;
        }

        .editor-help li {
          margin: 2px 0;
        }

        .editor-help code {
          background: rgba(255, 255, 255, 0.1);
          padding: 1px 4px;
          border-radius: 2px;
          font-family: monospace;
        }
      `}</style>
    </div>
  )
}

export default ShaderCodeEditor
