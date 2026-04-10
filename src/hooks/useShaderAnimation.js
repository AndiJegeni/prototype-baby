/**
 * useShaderAnimation Hook
 * Manages animation state for shaders
 */

import { useState, useCallback, useEffect, useRef } from 'react'
import animationLoop from '../webgl/AnimationLoop'

/**
 * Hook for managing shader animation state
 * @param {Object} initialAnimation - Initial animation config
 * @returns {Object} Animation state and controls
 */
export function useShaderAnimation(initialAnimation = {}) {
  const [animation, setAnimation] = useState({
    enabled: initialAnimation.enabled ?? false,
    playing: initialAnimation.playing ?? false,
    speed: initialAnimation.speed ?? 1.0,
  })

  const timeRef = useRef(0)
  const animationIdRef = useRef(null)

  // Toggle animation enabled
  const toggleEnabled = useCallback(() => {
    setAnimation(prev => ({
      ...prev,
      enabled: !prev.enabled,
      playing: !prev.enabled ? true : prev.playing,
    }))
  }, [])

  // Toggle play/pause
  const togglePlay = useCallback(() => {
    setAnimation(prev => ({
      ...prev,
      playing: !prev.playing,
    }))
  }, [])

  // Set speed
  const setSpeed = useCallback((speed) => {
    setAnimation(prev => ({
      ...prev,
      speed: Math.max(0.1, Math.min(5, speed)),
    }))
  }, [])

  // Reset animation time
  const reset = useCallback(() => {
    timeRef.current = 0
  }, [])

  // Get current time
  const getCurrentTime = useCallback(() => {
    return timeRef.current
  }, [])

  // Update animation from external config
  const updateFromConfig = useCallback((config) => {
    if (config) {
      setAnimation({
        enabled: config.enabled ?? false,
        playing: config.playing ?? false,
        speed: config.speed ?? 1.0,
      })
    }
  }, [])

  // Sync with external changes
  useEffect(() => {
    if (initialAnimation) {
      updateFromConfig(initialAnimation)
    }
  }, [initialAnimation, updateFromConfig])

  return {
    animation,
    setAnimation,
    toggleEnabled,
    togglePlay,
    setSpeed,
    reset,
    getCurrentTime,
    updateFromConfig,
  }
}

/**
 * Hook for tracking animation time
 * @param {boolean} enabled - Whether animation is enabled
 * @param {boolean} playing - Whether animation is playing
 * @param {number} speed - Animation speed multiplier
 * @param {Function} onFrame - Callback called each frame with (time, deltaTime)
 */
export function useAnimationFrame(enabled, playing, speed, onFrame) {
  const animationIdRef = useRef(null)
  const timeRef = useRef(0)

  useEffect(() => {
    if (!enabled || !playing) {
      // Clean up if not playing
      if (animationIdRef.current) {
        animationLoop.unregister(animationIdRef.current)
        animationIdRef.current = null
      }
      return
    }

    // Register animation callback
    animationIdRef.current = animationLoop.register((time, deltaTime) => {
      const scaledTime = time * speed
      timeRef.current = scaledTime
      onFrame?.(scaledTime, deltaTime * speed)
    })

    return () => {
      if (animationIdRef.current) {
        animationLoop.unregister(animationIdRef.current)
        animationIdRef.current = null
      }
    }
  }, [enabled, playing, speed, onFrame])

  return timeRef
}

export default useShaderAnimation
