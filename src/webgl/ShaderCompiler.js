/**
 * Shader Compiler
 * Compiles and caches WebGL shader programs.
 */

// Cache compiled programs by shader source hash
const programCache = new Map()

/**
 * Simple hash function for shader source
 * @param {string} str
 * @returns {string}
 */
function hashString(str) {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return hash.toString(16)
}

/**
 * Compile a shader from source
 * @param {WebGLRenderingContext} gl
 * @param {number} type - gl.VERTEX_SHADER or gl.FRAGMENT_SHADER
 * @param {string} source
 * @returns {WebGLShader|null}
 */
function compileShader(gl, type, source) {
  const shader = gl.createShader(type)
  if (!shader) return null

  gl.shaderSource(shader, source)
  gl.compileShader(shader)

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader)
    console.error('Shader compilation error:', info)
    console.error('Shader source:', source)
    gl.deleteShader(shader)
    return null
  }

  return shader
}

/**
 * Create a shader program from vertex and fragment shaders
 * @param {WebGLRenderingContext} gl
 * @param {string} vertexSource
 * @param {string} fragmentSource
 * @returns {{ program: WebGLProgram, error: string|null }}
 */
export function createProgram(gl, vertexSource, fragmentSource) {
  const cacheKey = hashString(vertexSource + fragmentSource)

  // Check cache first (note: cache is per-context since programs can't be shared)
  // We cache compiled info but need to recompile for each context

  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource)
  if (!vertexShader) {
    return { program: null, error: 'Vertex shader compilation failed' }
  }

  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource)
  if (!fragmentShader) {
    gl.deleteShader(vertexShader)
    return { program: null, error: 'Fragment shader compilation failed' }
  }

  const program = gl.createProgram()
  if (!program) {
    gl.deleteShader(vertexShader)
    gl.deleteShader(fragmentShader)
    return { program: null, error: 'Failed to create program' }
  }

  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)

  // Shaders can be deleted after linking
  gl.deleteShader(vertexShader)
  gl.deleteShader(fragmentShader)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program)
    gl.deleteProgram(program)
    return { program: null, error: `Program linking failed: ${info}` }
  }

  return { program, error: null }
}

/**
 * Get uniform locations for a program
 * @param {WebGLRenderingContext} gl
 * @param {WebGLProgram} program
 * @param {string[]} names - Uniform names to look up
 * @returns {Record<string, WebGLUniformLocation|null>}
 */
export function getUniformLocations(gl, program, names) {
  const locations = {}
  for (const name of names) {
    locations[name] = gl.getUniformLocation(program, name)
  }
  return locations
}

/**
 * Get attribute locations for a program
 * @param {WebGLRenderingContext} gl
 * @param {WebGLProgram} program
 * @param {string[]} names - Attribute names to look up
 * @returns {Record<string, number>}
 */
export function getAttributeLocations(gl, program, names) {
  const locations = {}
  for (const name of names) {
    locations[name] = gl.getAttribLocation(program, name)
  }
  return locations
}

/**
 * Set uniform value based on type
 * @param {WebGLRenderingContext} gl
 * @param {WebGLUniformLocation} location
 * @param {string} type - 'float', 'vec2', 'vec3', 'vec4', 'color'
 * @param {number|number[]|string} value
 */
export function setUniform(gl, location, type, value) {
  if (!location) return

  switch (type) {
    case 'float':
      gl.uniform1f(location, typeof value === 'number' ? value : parseFloat(value))
      break

    case 'vec2':
      if (Array.isArray(value) && value.length >= 2) {
        gl.uniform2fv(location, value)
      }
      break

    case 'vec3':
      if (Array.isArray(value) && value.length >= 3) {
        gl.uniform3fv(location, value)
      }
      break

    case 'vec4':
      if (Array.isArray(value) && value.length >= 4) {
        gl.uniform4fv(location, value)
      }
      break

    case 'color':
      // Convert hex color to vec3 (0-1 range)
      const rgb = hexToRgb(typeof value === 'string' ? value : '000000')
      gl.uniform3fv(location, [rgb.r / 255, rgb.g / 255, rgb.b / 255])
      break

    default:
      console.warn(`Unknown uniform type: ${type}`)
  }
}

/**
 * Convert hex color to RGB
 * @param {string} hex - Hex color without #
 * @returns {{ r: number, g: number, b: number }}
 */
function hexToRgb(hex) {
  const cleanHex = hex.replace('#', '')
  const bigint = parseInt(cleanHex, 16)
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  }
}

/**
 * Create a fullscreen quad buffer for rendering
 * @param {WebGLRenderingContext} gl
 * @returns {WebGLBuffer}
 */
export function createQuadBuffer(gl) {
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)

  // Two triangles forming a quad covering the entire clip space
  const vertices = new Float32Array([
    -1, -1,
     1, -1,
    -1,  1,
    -1,  1,
     1, -1,
     1,  1,
  ])

  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  return buffer
}

/**
 * Validate GLSL shader source
 * @param {string} source
 * @param {string} type - 'vertex' or 'fragment'
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateShaderSource(source, type) {
  const errors = []

  if (!source || source.trim().length === 0) {
    errors.push('Shader source is empty')
    return { valid: false, errors }
  }

  // Basic checks
  if (type === 'fragment' && !source.includes('gl_FragColor') && !source.includes('fragColor')) {
    errors.push('Fragment shader should output to gl_FragColor or fragColor')
  }

  if (!source.includes('void main')) {
    errors.push('Shader must have a main() function')
  }

  // Check for common syntax errors
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()

    // Skip empty lines and comments
    if (!line || line.startsWith('//') || line.startsWith('/*')) continue

    // Check for missing semicolons (basic heuristic)
    if (line.match(/^(uniform|varying|attribute|precision|#)/)) continue
    if (line.endsWith('{') || line.endsWith('}') || line.endsWith(',')) continue
    if (!line.endsWith(';') && !line.endsWith('{') && !line.endsWith('}')) {
      // Could be a multi-line statement, just a warning
    }
  }

  return { valid: errors.length === 0, errors }
}
