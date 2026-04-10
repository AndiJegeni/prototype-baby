/**
 * Shared Animation Loop
 * Single requestAnimationFrame loop for all animated shaders.
 * Avoids creating multiple RAF loops which can cause performance issues.
 */

class AnimationLoop {
  constructor() {
    // Map of callback id -> { callback, active }
    this.callbacks = new Map()
    this.nextId = 1
    this.animationFrameId = null
    this.isRunning = false
    this.startTime = 0
    this.lastFrameTime = 0
  }

  /**
   * Register a callback to be called each frame
   * @param {Function} callback - Called with (time, deltaTime) in seconds
   * @returns {number} Callback ID for unregistering
   */
  register(callback) {
    const id = this.nextId++
    this.callbacks.set(id, { callback, active: true })

    // Start the loop if not already running
    if (!this.isRunning) {
      this._start()
    }

    return id
  }

  /**
   * Unregister a callback
   * @param {number} id - Callback ID returned from register()
   */
  unregister(id) {
    this.callbacks.delete(id)

    // Stop loop if no callbacks remain
    if (this.callbacks.size === 0) {
      this._stop()
    }
  }

  /**
   * Pause a specific callback without unregistering
   * @param {number} id
   */
  pause(id) {
    const entry = this.callbacks.get(id)
    if (entry) {
      entry.active = false
    }
  }

  /**
   * Resume a paused callback
   * @param {number} id
   */
  resume(id) {
    const entry = this.callbacks.get(id)
    if (entry) {
      entry.active = true
      // Restart loop if needed
      if (!this.isRunning && this._hasActiveCallbacks()) {
        this._start()
      }
    }
  }

  /**
   * Check if any callbacks are active
   * @returns {boolean}
   */
  _hasActiveCallbacks() {
    for (const entry of this.callbacks.values()) {
      if (entry.active) return true
    }
    return false
  }

  /**
   * Start the animation loop
   */
  _start() {
    if (this.isRunning) return

    this.isRunning = true
    this.startTime = performance.now() / 1000
    this.lastFrameTime = this.startTime
    this._loop()
  }

  /**
   * Stop the animation loop
   */
  _stop() {
    if (!this.isRunning) return

    this.isRunning = false
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
  }

  /**
   * Main animation loop
   */
  _loop = () => {
    if (!this.isRunning) return

    const now = performance.now() / 1000
    const time = now - this.startTime
    const deltaTime = now - this.lastFrameTime
    this.lastFrameTime = now

    // Call all active callbacks
    for (const entry of this.callbacks.values()) {
      if (entry.active) {
        try {
          entry.callback(time, deltaTime)
        } catch (error) {
          console.error('Animation callback error:', error)
        }
      }
    }

    // Schedule next frame
    this.animationFrameId = requestAnimationFrame(this._loop)
  }

  /**
   * Get current animation time in seconds
   * @returns {number}
   */
  getCurrentTime() {
    if (!this.isRunning) return 0
    return performance.now() / 1000 - this.startTime
  }

  /**
   * Get number of registered callbacks
   * @returns {number}
   */
  getCallbackCount() {
    return this.callbacks.size
  }

  /**
   * Get number of active callbacks
   * @returns {number}
   */
  getActiveCount() {
    let count = 0
    for (const entry of this.callbacks.values()) {
      if (entry.active) count++
    }
    return count
  }
}

// Singleton instance
export const animationLoop = new AnimationLoop()

export default animationLoop
