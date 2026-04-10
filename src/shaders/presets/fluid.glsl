// ========================================
// FLUID / ORGANIC SHADERS
// ========================================

// --- Plasma ---
// PRESET_ID: fluid-plasma
/*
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
*/

// --- Lava Lamp ---
// PRESET_ID: fluid-lava
/*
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
*/

// --- Metaballs ---
// PRESET_ID: fluid-metaballs
/*
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_speed;
uniform float u_threshold;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * u_speed;

  // Define metaball centers
  vec2 ball1 = vec2(0.5 + sin(t) * 0.3, 0.5 + cos(t * 1.3) * 0.3);
  vec2 ball2 = vec2(0.5 + sin(t * 0.7 + 2.0) * 0.3, 0.5 + cos(t * 0.9 + 1.0) * 0.3);
  vec2 ball3 = vec2(0.5 + sin(t * 1.2 + 4.0) * 0.25, 0.5 + cos(t * 0.8 + 3.0) * 0.25);

  // Calculate field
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
*/

// --- Liquid ---
// PRESET_ID: fluid-liquid
/*
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_speed;
uniform float u_distortion;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time * u_speed;

  // Apply distortion
  uv.x += sin(uv.y * 10.0 + t) * u_distortion * 0.1;
  uv.y += cos(uv.x * 10.0 + t * 0.7) * u_distortion * 0.1;

  float v = sin(uv.x * 5.0 + t) * cos(uv.y * 5.0 + t * 0.8) +
            sin(length(uv - 0.5) * 10.0 - t * 2.0) * 0.5;

  float c = smoothstep(-1.0, 1.0, v);
  vec3 color = mix(u_color1, u_color2, c);

  gl_FragColor = vec4(color, 1.0);
}
*/
