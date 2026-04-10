/**
 * Shader Preset Registry
 * Contains all available shader presets with their configurations and GLSL source
 */

// Default vertex shader used by all presets
export const DEFAULT_VERTEX_SHADER = `
attribute vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

// Shader preset categories
export const SHADER_CATEGORIES = {
  gradients: {
    label: 'Gradients',
    description: 'Animated gradient effects',
  },
  fluid: {
    label: 'Fluid',
    description: 'Organic and fluid animations',
  },
  noise: {
    label: 'Noise',
    description: 'Procedural noise patterns',
  },
}

// All shader presets
export const SHADER_PRESETS = {
  // ====== GRADIENT PRESETS ======

  'gradient-rainbow': {
    id: 'gradient-rainbow',
    name: 'Rainbow',
    category: 'gradients',
    thumbnail: 'rainbow',
    uniforms: {
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
      u_angle: { type: 'float', value: 0, min: 0, max: 360, label: 'Angle' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform float u_speed;
uniform float u_angle;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;

  float radians = u_angle * 3.14159 / 180.0;
  vec2 center = vec2(0.5);
  uv -= center;
  float c = cos(radians);
  float s = sin(radians);
  uv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
  uv += center;

  float t = fract(uv.x + u_time * u_speed * 0.1);

  vec3 c1 = vec3(t, 1.0, 1.0);
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c1.xxx + K.xyz) * 6.0 - K.www);
  vec3 rgb = c1.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c1.y);

  gl_FragColor = vec4(rgb, 1.0);
}
`,
  },

  'gradient-two-color': {
    id: 'gradient-two-color',
    name: 'Two Color',
    category: 'gradients',
    thumbnail: 'two-color',
    uniforms: {
      u_color1: { type: 'color', value: '6366f1', label: 'Color 1' },
      u_color2: { type: 'color', value: 'ec4899', label: 'Color 2' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
      u_angle: { type: 'float', value: 0, min: 0, max: 360, label: 'Angle' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_speed;
uniform float u_angle;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;

  float radians = u_angle * 3.14159 / 180.0;
  vec2 center = vec2(0.5);
  uv -= center;
  float c = cos(radians);
  float s = sin(radians);
  uv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
  uv += center;

  float t = fract(uv.x + u_time * u_speed * 0.1);
  gl_FragColor = vec4(mix(u_color1, u_color2, t), 1.0);
}
`,
  },

  'gradient-wave': {
    id: 'gradient-wave',
    name: 'Wave',
    category: 'gradients',
    thumbnail: 'wave',
    uniforms: {
      u_color1: { type: 'color', value: '3b82f6', label: 'Color 1' },
      u_color2: { type: 'color', value: '8b5cf6', label: 'Color 2' },
      u_color3: { type: 'color', value: '06b6d4', label: 'Color 3' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
      u_frequency: { type: 'float', value: 6.0, min: 1, max: 20, label: 'Frequency' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform float u_speed;
uniform float u_frequency;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;

  float wave = sin(uv.x * u_frequency + u_time * u_speed) * 0.5 + 0.5;
  float wave2 = sin(uv.y * u_frequency * 0.8 + u_time * u_speed * 0.7) * 0.5 + 0.5;

  vec3 color = mix(u_color1, u_color2, wave);
  color = mix(color, u_color3, wave2 * 0.5);

  gl_FragColor = vec4(color, 1.0);
}
`,
  },

  'gradient-radial': {
    id: 'gradient-radial',
    name: 'Radial',
    category: 'gradients',
    thumbnail: 'radial',
    uniforms: {
      u_color1: { type: 'color', value: 'f97316', label: 'Center' },
      u_color2: { type: 'color', value: '7c3aed', label: 'Edge' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_speed;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 center = vec2(0.5);

  float dist = distance(uv, center) * 2.0;
  float t = fract(dist - u_time * u_speed * 0.1);

  gl_FragColor = vec4(mix(u_color1, u_color2, t), 1.0);
}
`,
  },

  // ====== FLUID PRESETS ======

  'fluid-plasma': {
    id: 'fluid-plasma',
    name: 'Plasma',
    category: 'fluid',
    thumbnail: 'plasma',
    uniforms: {
      u_color1: { type: 'color', value: 'ff00ff', label: 'Color 1' },
      u_color2: { type: 'color', value: '00ffff', label: 'Color 2' },
      u_color3: { type: 'color', value: 'ffff00', label: 'Color 3' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
      u_scale: { type: 'float', value: 2.0, min: 0.5, max: 5, label: 'Scale' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform float u_speed;
uniform float u_scale;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 p = (uv - 0.5) * u_scale;

  float t = u_time * u_speed;

  float v1 = sin(p.x * 10.0 + t);
  float v2 = sin(10.0 * (p.x * sin(t * 0.5) + p.y * cos(t * 0.3)) + t);
  float v3 = sin(sqrt(100.0 * (p.x * p.x + p.y * p.y)) + t);
  float v4 = sin(sqrt(50.0 * (p.x * p.x + 0.5 * p.y * p.y)) + t * 1.1);

  float v = (v1 + v2 + v3 + v4) * 0.25;

  vec3 color = mix(u_color1, u_color2, sin(v * 3.14159) * 0.5 + 0.5);
  color = mix(color, u_color3, sin(v * 3.14159 + 2.0) * 0.5 + 0.5);

  gl_FragColor = vec4(color, 1.0);
}
`,
  },

  'fluid-lava': {
    id: 'fluid-lava',
    name: 'Lava Lamp',
    category: 'fluid',
    thumbnail: 'lava',
    uniforms: {
      u_color1: { type: 'color', value: 'ff4500', label: 'Color 1' },
      u_color2: { type: 'color', value: 'ff8c00', label: 'Color 2' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
      u_blobSize: { type: 'float', value: 3.0, min: 1, max: 10, label: 'Blob Size' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_speed;
uniform float u_blobSize;

float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float noise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = random(i);
  float b = random(i + vec2(1.0, 0.0));
  float c = random(i + vec2(0.0, 1.0));
  float d = random(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * u_speed * 0.5;

  float n1 = noise(uv * u_blobSize + vec2(t, t * 0.7));
  float n2 = noise(uv * u_blobSize * 1.5 + vec2(-t * 0.8, t * 0.6));
  float n3 = noise(uv * u_blobSize * 0.5 + vec2(t * 0.4, -t * 0.9));

  float blob = smoothstep(0.3, 0.7, (n1 + n2 + n3) / 3.0);

  vec3 color = mix(u_color1, u_color2, blob);
  gl_FragColor = vec4(color, 1.0);
}
`,
  },

  'fluid-metaballs': {
    id: 'fluid-metaballs',
    name: 'Metaballs',
    category: 'fluid',
    thumbnail: 'metaballs',
    uniforms: {
      u_color1: { type: 'color', value: '1e1b4b', label: 'Background' },
      u_color2: { type: 'color', value: 'a855f7', label: 'Balls' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
      u_threshold: { type: 'float', value: 2.0, min: 1, max: 5, label: 'Threshold' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_speed;
uniform float u_threshold;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * u_speed;

  vec2 ball1 = vec2(0.5 + sin(t) * 0.3, 0.5 + cos(t * 1.3) * 0.3);
  vec2 ball2 = vec2(0.5 + sin(t * 0.7 + 2.0) * 0.3, 0.5 + cos(t * 0.9 + 1.0) * 0.3);
  vec2 ball3 = vec2(0.5 + sin(t * 1.2 + 4.0) * 0.25, 0.5 + cos(t * 0.8 + 3.0) * 0.25);

  float r1 = 0.15;
  float r2 = 0.12;
  float r3 = 0.1;

  float field = r1 / distance(uv, ball1);
  field += r2 / distance(uv, ball2);
  field += r3 / distance(uv, ball3);

  float shape = smoothstep(u_threshold - 0.5, u_threshold + 0.5, field);

  vec3 color = mix(u_color1, u_color2, shape);
  gl_FragColor = vec4(color, 1.0);
}
`,
  },

  'fluid-liquid': {
    id: 'fluid-liquid',
    name: 'Liquid',
    category: 'fluid',
    thumbnail: 'liquid',
    uniforms: {
      u_color1: { type: 'color', value: '0ea5e9', label: 'Color 1' },
      u_color2: { type: 'color', value: '22d3ee', label: 'Color 2' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
      u_distortion: { type: 'float', value: 1.0, min: 0, max: 3, label: 'Distortion' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_speed;
uniform float u_distortion;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * u_speed;

  uv.x += sin(uv.y * 10.0 + t) * u_distortion * 0.1;
  uv.y += cos(uv.x * 10.0 + t * 0.7) * u_distortion * 0.1;

  float v = sin(uv.x * 5.0 + t) * cos(uv.y * 5.0 + t * 0.8) +
            sin(length(uv - 0.5) * 10.0 - t * 2.0) * 0.5;

  float c = smoothstep(-1.0, 1.0, v);
  vec3 color = mix(u_color1, u_color2, c);

  gl_FragColor = vec4(color, 1.0);
}
`,
  },

  // ====== NOISE PRESETS ======

  'noise-simplex': {
    id: 'noise-simplex',
    name: 'Simplex',
    category: 'noise',
    thumbnail: 'simplex',
    uniforms: {
      u_color1: { type: 'color', value: '1e293b', label: 'Color 1' },
      u_color2: { type: 'color', value: 'f8fafc', label: 'Color 2' },
      u_scale: { type: 'float', value: 3.0, min: 1, max: 10, label: 'Scale' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_scale;
uniform float u_speed;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                      -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m;
  m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * u_speed * 0.5;

  float n = snoise(uv * u_scale + vec2(t, t * 0.7));
  n = n * 0.5 + 0.5;

  vec3 color = mix(u_color1, u_color2, n);
  gl_FragColor = vec4(color, 1.0);
}
`,
  },

  'noise-fbm': {
    id: 'noise-fbm',
    name: 'Fractal Noise',
    category: 'noise',
    thumbnail: 'fbm',
    uniforms: {
      u_color1: { type: 'color', value: '0f172a', label: 'Color 1' },
      u_color2: { type: 'color', value: 'e2e8f0', label: 'Color 2' },
      u_scale: { type: 'float', value: 4.0, min: 1, max: 10, label: 'Scale' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
      u_octaves: { type: 'float', value: 5.0, min: 1, max: 8, label: 'Detail' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_scale;
uniform float u_speed;
uniform float u_octaves;

float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float noise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = random(i);
  float b = random(i + vec2(1.0, 0.0));
  float c = random(i + vec2(0.0, 1.0));
  float d = random(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 st) {
  float value = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;
  int oct = int(u_octaves);
  for (int i = 0; i < 8; i++) {
    if (i >= oct) break;
    value += amplitude * noise(st * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * u_speed * 0.3;

  float n = fbm(uv * u_scale + vec2(t, t * 0.5));

  vec3 color = mix(u_color1, u_color2, n);
  gl_FragColor = vec4(color, 1.0);
}
`,
  },

  'noise-worley': {
    id: 'noise-worley',
    name: 'Cellular',
    category: 'noise',
    thumbnail: 'worley',
    uniforms: {
      u_color1: { type: 'color', value: '0c0a09', label: 'Cell' },
      u_color2: { type: 'color', value: 'fbbf24', label: 'Border' },
      u_scale: { type: 'float', value: 5.0, min: 2, max: 15, label: 'Cells' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_scale;
uniform float u_speed;

vec2 random2(vec2 st) {
  st = vec2(dot(st, vec2(127.1, 311.7)), dot(st, vec2(269.5, 183.3)));
  return fract(sin(st) * 43758.5453123);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * u_speed * 0.5;

  vec2 st = uv * u_scale;
  vec2 i_st = floor(st);
  vec2 f_st = fract(st);

  float m_dist = 1.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 neighbor = vec2(float(x), float(y));
      vec2 point = random2(i_st + neighbor);
      point = 0.5 + 0.5 * sin(t + 6.2831 * point);
      vec2 diff = neighbor + point - f_st;
      float dist = length(diff);
      m_dist = min(m_dist, dist);
    }
  }

  vec3 color = mix(u_color1, u_color2, m_dist);
  gl_FragColor = vec4(color, 1.0);
}
`,
  },

  'noise-static': {
    id: 'noise-static',
    name: 'Static',
    category: 'noise',
    thumbnail: 'static',
    uniforms: {
      u_color1: { type: 'color', value: '000000', label: 'Color 1' },
      u_color2: { type: 'color', value: 'ffffff', label: 'Color 2' },
      u_intensity: { type: 'float', value: 1.0, min: 0, max: 1, label: 'Intensity' },
      u_speed: { type: 'float', value: 1.0, min: 0, max: 5, label: 'Speed' },
    },
    fragmentShader: `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_intensity;
uniform float u_speed;

float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = floor(u_time * u_speed * 30.0);

  float n = random(uv + t);
  n = mix(0.5, n, u_intensity);

  vec3 color = mix(u_color1, u_color2, n);
  gl_FragColor = vec4(color, 1.0);
}
`,
  },
}

/**
 * Get all presets in a category
 * @param {string} category
 * @returns {Array}
 */
export function getPresetsByCategory(category) {
  return Object.values(SHADER_PRESETS).filter(preset => preset.category === category)
}

/**
 * Get a preset by ID
 * @param {string} id
 * @returns {Object|undefined}
 */
export function getPreset(id) {
  return SHADER_PRESETS[id]
}

/**
 * Get all preset IDs
 * @returns {string[]}
 */
export function getAllPresetIds() {
  return Object.keys(SHADER_PRESETS)
}

/**
 * Create default uniforms for a preset
 * @param {string} presetId
 * @returns {Record<string, { type: string, value: any }>}
 */
export function createDefaultUniforms(presetId) {
  const preset = SHADER_PRESETS[presetId]
  if (!preset) return {}

  const uniforms = {}
  for (const [key, config] of Object.entries(preset.uniforms)) {
    uniforms[key] = { ...config }
  }
  return uniforms
}
