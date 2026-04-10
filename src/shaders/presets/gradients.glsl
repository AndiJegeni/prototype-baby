// ========================================
// ANIMATED GRADIENT SHADERS
// ========================================

// --- Rainbow Gradient ---
// PRESET_ID: gradient-rainbow
/*
uniform float u_time;
uniform vec2 u_resolution;
uniform float u_speed;
uniform float u_angle;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;

  // Rotate UV based on angle
  float radians = u_angle * 3.14159 / 180.0;
  vec2 center = vec2(0.5);
  uv -= center;
  float c = cos(radians);
  float s = sin(radians);
  uv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
  uv += center;

  float t = fract(uv.x + u_time * u_speed * 0.1);

  // HSV to RGB conversion for rainbow
  vec3 c1 = vec3(t, 1.0, 1.0);
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c1.xxx + K.xyz) * 6.0 - K.www);
  vec3 rgb = c1.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c1.y);

  gl_FragColor = vec4(rgb, 1.0);
}
*/

// --- Two Color Gradient ---
// PRESET_ID: gradient-two-color
/*
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_speed;
uniform float u_angle;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;

  // Rotate UV based on angle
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
*/

// --- Wave Gradient ---
// PRESET_ID: gradient-wave
/*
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
*/

// --- Radial Gradient ---
// PRESET_ID: gradient-radial
/*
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
*/
