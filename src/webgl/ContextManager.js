/**
 * WebGL Context Manager
 * Manages a pool of WebGL contexts with LRU eviction.
 * Browsers limit WebGL contexts to ~8-16, so we pool max 4.
 */

const MAX_CONTEXTS = 4

class ContextManager {
  constructor() {
    // Map of shapeId -> { canvas, gl, lastUsed }
    this.contexts = new Map()
    // Track order for LRU eviction
    this.accessOrder = []
  }

  /**
   * Get or create a WebGL context for a shape
   * @param {string} shapeId - Unique shape identifier
   * @param {HTMLCanvasElement} canvas - Canvas element to get context from
   * @returns {WebGLRenderingContext|null} The WebGL context or null if failed
   */
  getContext(shapeId, canvas) {
    // Check if we already have a context for this shape
    if (this.contexts.has(shapeId)) {
      const entry = this.contexts.get(shapeId)
      // Update canvas reference if changed
      if (entry.canvas !== canvas) {
        // Canvas changed, need to get new context
        entry.canvas = canvas
        entry.gl = this._createContext(canvas)
      }
      this._updateAccessOrder(shapeId)
      entry.lastUsed = Date.now()
      return entry.gl
    }

    // Need to create new context
    // Check if we need to evict
    if (this.contexts.size >= MAX_CONTEXTS) {
      this._evictLRU()
    }

    const gl = this._createContext(canvas)
    if (!gl) return null

    this.contexts.set(shapeId, {
      canvas,
      gl,
      lastUsed: Date.now(),
    })
    this.accessOrder.push(shapeId)

    return gl
  }

  /**
   * Create a WebGL context from canvas
   * @param {HTMLCanvasElement} canvas
   * @returns {WebGLRenderingContext|null}
   */
  _createContext(canvas) {
    const contextOptions = {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      preserveDrawingBuffer: false,
    }

    let gl = canvas.getContext('webgl2', contextOptions)
    if (!gl) {
      gl = canvas.getContext('webgl', contextOptions)
    }
    if (!gl) {
      gl = canvas.getContext('experimental-webgl', contextOptions)
    }

    return gl
  }

  /**
   * Update access order for LRU tracking
   * @param {string} shapeId
   */
  _updateAccessOrder(shapeId) {
    const index = this.accessOrder.indexOf(shapeId)
    if (index > -1) {
      this.accessOrder.splice(index, 1)
    }
    this.accessOrder.push(shapeId)
  }

  /**
   * Evict the least recently used context
   */
  _evictLRU() {
    if (this.accessOrder.length === 0) return

    const lruShapeId = this.accessOrder.shift()
    const entry = this.contexts.get(lruShapeId)

    if (entry && entry.gl) {
      // Try to lose the context to free GPU resources
      const ext = entry.gl.getExtension('WEBGL_lose_context')
      if (ext) {
        ext.loseContext()
      }
    }

    this.contexts.delete(lruShapeId)
  }

  /**
   * Release a specific context
   * @param {string} shapeId
   */
  releaseContext(shapeId) {
    const entry = this.contexts.get(shapeId)
    if (entry && entry.gl) {
      const ext = entry.gl.getExtension('WEBGL_lose_context')
      if (ext) {
        ext.loseContext()
      }
    }
    this.contexts.delete(shapeId)
    const index = this.accessOrder.indexOf(shapeId)
    if (index > -1) {
      this.accessOrder.splice(index, 1)
    }
  }

  /**
   * Check if a context exists for a shape
   * @param {string} shapeId
   * @returns {boolean}
   */
  hasContext(shapeId) {
    return this.contexts.has(shapeId)
  }

  /**
   * Get number of active contexts
   * @returns {number}
   */
  getActiveCount() {
    return this.contexts.size
  }

  /**
   * Release all contexts
   */
  releaseAll() {
    for (const shapeId of this.contexts.keys()) {
      this.releaseContext(shapeId)
    }
  }
}

// Singleton instance
export const contextManager = new ContextManager()

export default contextManager
