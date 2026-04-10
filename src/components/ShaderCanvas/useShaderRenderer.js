/**
 * useShaderRenderer Hook
 * Manages WebGL rendering for shape shaders
 */

import { useRef, useEffect, useCallback } from 'react'
import contextManager from '../../webgl/ContextManager'
import animationLoop from '../../webgl/AnimationLoop'
import { createProgram, getUniformLocations, setUniform, createQuadBuffer } from '../../webgl/ShaderCompiler'
import { DEFAULT_VERTEX_SHADER, getPreset } from '../../shaders/presets'

/**
 * Hook for managing shader rendering on a canvas
 * @param {Object} options
 * @param {string} options.shapeId - Unique shape ID
 * @param {Object} options.shaderConfig - ShaderConfig from shape meta
 * @param {number} options.width - Canvas width
 * @param {number} options.height - Canvas height
 * @returns {Object} { canvasRef, error }
 */
export function useShaderRenderer({ shapeId, shaderConfig, width, height }) {
  const canvasRef = useRef(null)
  const glRef = useRef(null)
  const programRef = useRef(null)
  const uniformLocationsRef = useRef({})
  const quadBufferRef = useRef(null)
  const animationIdRef = useRef(null)
  const errorRef = useRef(null)
  const accumulatedTimeRef = useRef(0)

  // Get fragment shader source
  const getFragmentShader = useCallback(() => {
    if (shaderConfig?.customGLSL?.fragmentShader) {
      return shaderConfig.customGLSL.fragmentShader
    }
    if (shaderConfig?.preset) {
      const preset = getPreset(shaderConfig.preset)
      return preset?.fragmentShader || null
    }
    return null
  }, [shaderConfig?.customGLSL?.fragmentShader, shaderConfig?.preset])

  // Get vertex shader source
  const getVertexShader = useCallback(() => {
    if (shaderConfig?.customGLSL?.vertexShader) {
      return shaderConfig.customGLSL.vertexShader
    }
    return DEFAULT_VERTEX_SHADER
  }, [shaderConfig?.customGLSL?.vertexShader])

  // Initialize WebGL
  const initGL = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return false

    const gl = contextManager.getContext(shapeId, canvas)
    if (!gl) {
      errorRef.current = 'Failed to get WebGL context'
      return false
    }
    glRef.current = gl

    // Create quad buffer for fullscreen rendering
    quadBufferRef.current = createQuadBuffer(gl)

    return true
  }, [shapeId])

  // Compile shader program
  const compileShader = useCallback(() => {
    const gl = glRef.current
    if (!gl) return false

    const fragmentSource = getFragmentShader()
    if (!fragmentSource) {
      errorRef.current = 'No fragment shader source'
      return false
    }

    const vertexSource = getVertexShader()
    const { program, error } = createProgram(gl, vertexSource, fragmentSource)

    if (error) {
      errorRef.current = error
      return false
    }

    // Clean up old program
    if (programRef.current) {
      gl.deleteProgram(programRef.current)
    }

    programRef.current = program
    errorRef.current = null

    // Get uniform locations
    const uniformNames = [
      'u_time',
      'u_resolution',
      ...Object.keys(shaderConfig?.uniforms || {}),
    ]
    uniformLocationsRef.current = getUniformLocations(gl, program, uniformNames)

    return true
  }, [getFragmentShader, getVertexShader, shaderConfig?.uniforms])

  // Render frame
  const render = useCallback((time) => {
    const gl = glRef.current
    const program = programRef.current
    if (!gl || !program) return

    const canvas = canvasRef.current
    if (!canvas) return

    // Update canvas size if needed
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    gl.useProgram(program)

    // Set up position attribute
    const positionLocation = gl.getAttribLocation(program, 'a_position')
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBufferRef.current)
    gl.enableVertexAttribArray(positionLocation)
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0)

    // Set built-in uniforms
    const locs = uniformLocationsRef.current
    if (locs.u_time) {
      const speed = shaderConfig?.animation?.speed || 1.0
      gl.uniform1f(locs.u_time, time * speed)
    }
    if (locs.u_resolution) {
      gl.uniform2f(locs.u_resolution, canvas.width, canvas.height)
    }

    // Set custom uniforms
    if (shaderConfig?.uniforms) {
      // Find a visible color to use as fallback for hidden colors
      const visibleColor = Object.values(shaderConfig.uniforms)
        .find(u => u.type === 'color' && !u.hidden)?.value || '000000'

      for (const [name, config] of Object.entries(shaderConfig.uniforms)) {
        if (locs[name]) {
          // If color is hidden, substitute with a visible color
          if (config.type === 'color' && config.hidden) {
            setUniform(gl, locs[name], config.type, visibleColor)
          } else {
            setUniform(gl, locs[name], config.type, config.value)
          }
        }
      }
    }

    // Draw
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }, [width, height, shaderConfig?.uniforms, shaderConfig?.animation?.speed])

  // Set up animation loop
  useEffect(() => {
    if (!shaderConfig?.enabled) {
      // Clean up if disabled
      if (animationIdRef.current) {
        animationLoop.unregister(animationIdRef.current)
        animationIdRef.current = null
      }
      return
    }

    // Initialize GL and compile shader
    if (!initGL()) return
    if (!compileShader()) return

    // Initial render
    render(accumulatedTimeRef.current)

    // Set up animation if enabled
    if (shaderConfig?.animation?.enabled) {
      animationIdRef.current = animationLoop.register((time) => {
        if (shaderConfig?.animation?.playing !== false) {
          accumulatedTimeRef.current = time
          render(time)
        }
      })
    }

    return () => {
      if (animationIdRef.current) {
        animationLoop.unregister(animationIdRef.current)
        animationIdRef.current = null
      }
    }
  }, [shaderConfig?.enabled, shaderConfig?.animation?.enabled, shaderConfig?.animation?.playing, initGL, compileShader, render])

  // Recompile when shader source changes
  useEffect(() => {
    if (!shaderConfig?.enabled || !glRef.current) return
    compileShader()
    render(accumulatedTimeRef.current)
  }, [shaderConfig?.preset, shaderConfig?.customGLSL?.fragmentShader, compileShader, render, shaderConfig?.enabled])

  // Re-render when uniforms change
  useEffect(() => {
    if (!shaderConfig?.enabled || !glRef.current || !programRef.current) return
    render(accumulatedTimeRef.current)
  }, [shaderConfig?.uniforms, render, shaderConfig?.enabled])

  // Handle play/pause
  useEffect(() => {
    if (!animationIdRef.current) return

    if (shaderConfig?.animation?.playing) {
      animationLoop.resume(animationIdRef.current)
    } else {
      animationLoop.pause(animationIdRef.current)
    }
  }, [shaderConfig?.animation?.playing])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationIdRef.current) {
        animationLoop.unregister(animationIdRef.current)
      }
      contextManager.releaseContext(shapeId)
    }
  }, [shapeId])

  return {
    canvasRef,
    error: errorRef.current,
  }
}

export default useShaderRenderer
