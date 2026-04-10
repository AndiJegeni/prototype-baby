/**
 * Universal project scaffolder for WebContainer.
 *
 * Pipeline:
 *   1. Ensure package.json (create or patch)
 *   2. Ensure vite.config (create if missing with @/ alias, clean Tailwind plugin from existing)
 *   3. Handle Tailwind CSS (Play CDN injection, CSS cleanup, dep removal)
 *   4. Ensure index.html with valid entry point + rewrite @/ aliases to relative paths
 *   5. Inline binary asset imports as data URLs (bypasses Vite file serving)
 *   6. Inline CSS url() binary references as data URLs
 *   7. Inject runtime tracker for element selection (cross-origin adapted)
 */

import { runtimeTrackerScript } from '../iframe/runtimeTracker'

function safeParse(json) {
  try { return JSON.parse(json) } catch { return null }
}

const ENTRY_CANDIDATES = [
  '/src/main.tsx', '/src/main.ts', '/src/main.jsx', '/src/main.js',
  '/src/index.tsx', '/src/index.ts', '/src/index.jsx', '/src/index.js',
  '/src/App.tsx', '/src/App.jsx', '/src/App.js',
  '/main.tsx', '/main.ts', '/main.jsx', '/main.js',
  '/index.tsx', '/index.ts', '/index.jsx', '/index.js',
  '/App.tsx', '/App.jsx', '/App.js',
]

const CONFIG_FILES = /\/(vite\.config|tsconfig|package|postcss\.config|tailwind\.config|eslint|babel\.config|jest\.config)\./

function findEntryFile(paths) {
  for (const c of ENTRY_CANDIDATES) {
    if (paths.includes(c)) return c
  }
  return paths.find(p => /\.(tsx|jsx|ts|js)$/.test(p) && !CONFIG_FILES.test(p)) || '/index.js'
}

// Packages that are Tailwind BUILD deps (remove these — Play CDN replaces them)
const TW_BUILD_DEPS = ['tailwindcss', '@tailwindcss/vite', '@tailwindcss/postcss', '@tailwindcss/cli', 'autoprefixer']

const TAILWIND_CDN_SCRIPT = `<script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            border: "var(--border)",
            input: "var(--input)",
            ring: "var(--ring)",
            background: "var(--background)",
            foreground: "var(--foreground)",
            primary: { DEFAULT: "var(--primary)", foreground: "var(--primary-foreground)" },
            secondary: { DEFAULT: "var(--secondary)", foreground: "var(--secondary-foreground)" },
            destructive: { DEFAULT: "var(--destructive)", foreground: "var(--destructive-foreground)" },
            muted: { DEFAULT: "var(--muted)", foreground: "var(--muted-foreground)" },
            accent: { DEFAULT: "var(--accent)", foreground: "var(--accent-foreground)" },
            popover: { DEFAULT: "var(--popover)", foreground: "var(--popover-foreground)" },
            card: { DEFAULT: "var(--card)", foreground: "var(--card-foreground)" },
            sidebar: {
              DEFAULT: "var(--sidebar-background)",
              foreground: "var(--sidebar-foreground)",
              primary: "var(--sidebar-primary)",
              "primary-foreground": "var(--sidebar-primary-foreground)",
              accent: "var(--sidebar-accent)",
              "accent-foreground": "var(--sidebar-accent-foreground)",
              border: "var(--sidebar-border)",
              ring: "var(--sidebar-ring)",
            },
          },
          borderRadius: {
            lg: "var(--radius)",
            md: "calc(var(--radius) - 2px)",
            sm: "calc(var(--radius) - 4px)",
          },
        },
      },
    }
  </script>`

const PLACEHOLDER_IMG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='

const MIME_TYPES = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', avif: 'image/avif',
  svg: 'image/svg+xml', ico: 'image/x-icon', bmp: 'image/bmp',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf',
  otf: 'font/otf', eot: 'application/vnd.ms-fontobject',
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg',
  mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf',
}

function getMimeType(filePath) {
  const ext = filePath.split('.').pop().toLowerCase()
  return MIME_TYPES[ext] || 'application/octet-stream'
}

export function scaffoldProject(files, template, dependencies) {
  const result = { ...files }
  const paths = Object.keys(files)
  const pkg = files['/package.json'] ? safeParse(files['/package.json']?.code) : null

  console.log('[Scaffolder] Input:', paths.length, 'files |',
    paths.filter(p => files[p]?.binary).length, 'binary |',
    paths.filter(p => /\.css$/.test(p)).length, 'CSS')

  // ── 1. PACKAGE.JSON ──────────────────────────────────────────────────
  const hasReactFiles = paths.some(p => /\.(jsx|tsx)$/.test(p))
  const hasTsFiles = paths.some(p => /\.tsx?$/.test(p))
  const hasVueFiles = paths.some(p => /\.vue$/.test(p))

  if (!pkg) {
    const deps = { ...(dependencies || {}) }
    const devDeps = { vite: 'latest' }
    if (hasReactFiles) {
      deps.react = deps.react || 'latest'
      deps['react-dom'] = deps['react-dom'] || 'latest'
      devDeps['@vitejs/plugin-react'] = 'latest'
    }
    if (hasTsFiles) devDeps.typescript = 'latest'
    if (hasVueFiles) { deps.vue = deps.vue || 'latest'; devDeps['@vitejs/plugin-vue'] = 'latest' }
    result['/package.json'] = {
      code: JSON.stringify({ name: 'project', private: true, scripts: { dev: 'vite' }, dependencies: deps, devDependencies: devDeps }, null, 2),
    }
    console.log('[Scaffolder] Created package.json')
  } else if (!pkg.scripts?.dev && !pkg.scripts?.start) {
    const patched = { ...pkg, scripts: { ...(pkg.scripts || {}), dev: 'vite' } }
    patched.devDependencies = { ...(patched.devDependencies || {}), vite: 'latest' }
    if (hasReactFiles && !patched.devDependencies['@vitejs/plugin-react']) {
      patched.devDependencies['@vitejs/plugin-react'] = 'latest'
    }
    result['/package.json'] = { code: JSON.stringify(patched, null, 2) }
    console.log('[Scaffolder] Patched package.json with dev script')
  }

  // ── 2. VITE CONFIG ───────────────────────────────────────────────────
  const currentPkg = safeParse(result['/package.json']?.code)
  const usesVite = currentPkg?.scripts?.dev?.includes('vite')
  const hasViteConfig = paths.some(p => /\/vite\.config\.(js|ts|mjs|cjs)$/.test(p))

  if (usesVite && !hasViteConfig) {
    const plugins = hasReactFiles ? "import react from '@vitejs/plugin-react'\n" : ''
    const pluginList = hasReactFiles ? 'plugins: [react()]' : ''
    result['/vite.config.js'] = {
      code: `import { defineConfig } from 'vite'\n${plugins}export default defineConfig({\n  ${pluginList ? pluginList + ',' : ''}\n  resolve: { alias: { '@': '/src' } }\n})`,
    }
    console.log('[Scaffolder] Created vite.config.js')
  }

  // Remove @tailwindcss/vite plugin from existing vite config
  const viteConfigPath = paths.find(p => /\/vite\.config\.(ts|js|mjs|cjs)$/.test(p))
  if (viteConfigPath && result[viteConfigPath]?.code) {
    let vc = result[viteConfigPath].code
    const before = vc
    vc = vc.replace(/import\s+\w+\s+from\s+['"]@tailwindcss\/vite['"]\s*;?\n?/g, '')
    vc = vc.replace(/,?\s*tailwindcss\(\)/g, '')
    vc = vc.replace(/tailwindcss\(\)\s*,?\s*/g, '')
    if (vc !== before) result[viteConfigPath] = { ...result[viteConfigPath], code: vc }
  }

  // ── 3. TAILWIND → PLAY CDN ──────────────────────────────────────────
  const allDeps = { ...pkg?.dependencies, ...pkg?.devDependencies }
  const hasTailwind = TW_BUILD_DEPS.some(d => allDeps[d])

  if (hasTailwind) {
    // 3a. Remove Tailwind build deps from package.json (keep tailwind-merge etc.)
    const p2 = safeParse(result['/package.json']?.code)
    if (p2) {
      for (const group of [p2.dependencies, p2.devDependencies]) {
        if (!group) continue
        for (const dep of TW_BUILD_DEPS) delete group[dep]
      }
      result['/package.json'] = { code: JSON.stringify(p2, null, 2) }
    }

    // 3b. Empty postcss.config
    const postcssPath = paths.find(p => /\/postcss\.config\.(mjs|js|cjs|ts)$/.test(p))
    if (postcssPath) result[postcssPath] = { code: 'export default { plugins: {} }\n' }

    // 3c. Clean ALL CSS files — strip Tailwind directives, convert @apply
    for (const [fp, file] of Object.entries(result)) {
      if (!/\.css$/.test(fp) || file?.binary) continue
      const orig = typeof file === 'string' ? file : file?.code || ''
      let css = orig
      // v4 directives
      css = css.replace(/@import\s+['"]tailwindcss(?:\/[^'"]*)?['"]\s*[^;]*;\n?/g, '')
      css = css.replace(/@source\s+[^;]+;\n?/g, '')
      css = css.replace(/@custom-variant\s+[^;]+;\n?/g, '')
      // v3 directives
      css = css.replace(/@tailwind\s+\w+;\n?/g, '')
      // @apply conversions
      css = css.replace(/@apply\s+border-border\s*;/g, 'border-color: var(--border);')
      css = css.replace(/\s*@apply\s+[^;]+;\n?/g, '\n')
      if (css !== orig) result[fp] = { ...(typeof file === 'object' ? file : {}), code: css }
    }

    console.log('[Scaffolder] Tailwind → Play CDN (removed build deps, cleaned CSS)')
  }

  // ── 4. INDEX.HTML ────────────────────────────────────────────────────
  // 4a. Create if missing
  if (usesVite && !result['/index.html']) {
    const entry = findEntryFile(Object.keys(result))
    result['/index.html'] = {
      code: `<!DOCTYPE html>\n<html lang="en">\n<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>\n<body>\n  <div id="root"></div>\n  <script type="module" src="${entry}"></script>\n</body>\n</html>`,
    }
    console.log('[Scaffolder] Created index.html with entry:', entry)
  }

  // 4b. Inject Tailwind CDN into <head> (BEFORE entry validation so CDN script isn't mistaken for entry)
  if (hasTailwind && result['/index.html']?.code) {
    let html = result['/index.html'].code
    if (html.includes('</head>')) {
      html = html.replace('</head>', '  ' + TAILWIND_CDN_SCRIPT + '\n</head>')
    } else {
      html = TAILWIND_CDN_SCRIPT + '\n' + html
    }
    result['/index.html'] = { code: html }
  }

  // 4c. Validate entry point — only match <script type="module" src="...">
  const html = result['/index.html']?.code
  if (usesVite && html) {
    // Match type="module" scripts specifically (not CDN scripts)
    const moduleScriptRe = /<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*>|<script\b[^>]*src=["']([^"']+)["'][^>]*type=["']module["'][^>]*>/
    const m = html.match(moduleScriptRe)
    const entrySrc = m?.[1] || m?.[2]

    if (entrySrc) {
      const resolved = entrySrc.startsWith('/') ? entrySrc : '/' + entrySrc
      const allPaths = Object.keys(result)
      if (!allPaths.includes(resolved)) {
        const actual = findEntryFile(allPaths)
        if (allPaths.includes(actual)) {
          result['/index.html'] = { code: html.replace(entrySrc, actual) }
          console.log('[Scaffolder] Fixed entry:', entrySrc, '→', actual)
        } else {
          // Create the missing entry file
          const isReact = /\.(tsx|jsx)$/.test(resolved)
          const comp = allPaths.find(p => /\.(tsx|jsx)$/.test(p) && !CONFIG_FILES.test(p))
          if (isReact || comp) {
            const imp = comp ? comp.replace(/\.(tsx|jsx)$/, '').replace(/^\//, './') : null
            result[resolved] = {
              code: imp
                ? `import React from 'react'\nimport { createRoot } from 'react-dom/client'\nimport App from '${imp}'\ncreateRoot(document.getElementById('root')).render(<App />)`
                : `import React from 'react'\nimport { createRoot } from 'react-dom/client'\ncreateRoot(document.getElementById('root')).render(<h1>App</h1>)`,
            }
          } else {
            result[resolved] = { code: "document.getElementById('root').innerHTML = '<h1>App</h1>'" }
          }
          console.log('[Scaffolder] Created missing entry:', resolved)
        }
      }
    }
  }

  // ── 4d. REWRITE @/ ALIASES ────────────────────────────────────────────
  // Convert @/ import paths to relative paths so they resolve without vite alias config
  for (const [fp, file] of Object.entries(result)) {
    if (!/\.(tsx|jsx|ts|js)$/.test(fp) || file?.binary) continue
    const code = typeof file === 'string' ? file : file?.code || ''

    const newCode = code.replace(/(['"])@\/([^'"]+)\1/g, (match, quote, aliasPath) => {
      const targetPath = '/src/' + aliasPath
      const currentDir = fp.substring(0, fp.lastIndexOf('/'))

      const fromParts = currentDir.split('/').filter(Boolean)
      const toParts = targetPath.split('/').filter(Boolean)

      let common = 0
      while (common < fromParts.length && common < toParts.length && fromParts[common] === toParts[common]) {
        common++
      }

      const ups = fromParts.length - common
      const remaining = toParts.slice(common).join('/')
      const relative = ups === 0 ? './' + remaining : '../'.repeat(ups) + remaining
      return quote + relative + quote
    })

    if (newCode !== code) {
      result[fp] = { ...(typeof file === 'object' ? file : {}), code: newCode }
    }
  }
  console.log('[Scaffolder] Rewrote @/ aliases to relative paths')

  // ── 5. INLINE BINARY ASSET IMPORTS ──────────────────────────────────
  // Some binary files may not have been imported (size limits, fetch errors, weird filenames).
  // Replace their import statements with inline placeholder data URLs.
  const ASSET_RE = /import\s+(\w+)\s+from\s+['"]([^'"]+\.(?:png|jpe?g|gif|webp|ico|bmp|avif|mp4|mp3|wav|ogg|woff2?|ttf|eot|otf|pdf))['"];?/g
  const allResultPaths = new Set(Object.keys(result))

  for (const [fp, file] of Object.entries(result)) {
    if (!/\.(tsx|jsx|ts|js)$/.test(fp) || file?.binary) continue
    const code = typeof file === 'string' ? file : file?.code || ''
    let patched = false

    const newCode = code.replace(ASSET_RE, (match, varName, assetPath) => {
      let resolved = assetPath
      if (resolved.startsWith('@/')) {
        resolved = '/src/' + resolved.slice(2)
      } else if (resolved.startsWith('./') || resolved.startsWith('../')) {
        const dir = fp.substring(0, fp.lastIndexOf('/'))
        const segs = (dir + '/' + resolved).split('/')
        const parts = []
        for (const s of segs) {
          if (s === '..') parts.pop()
          else if (s !== '.' && s !== '') parts.push(s)
        }
        resolved = '/' + parts.join('/')
      }
      if (!resolved.startsWith('/')) resolved = '/' + resolved
      if (allResultPaths.has(resolved)) {
        const resolvedFile = result[resolved]
        if (resolvedFile?.binary) {
          // Inline as data URL — bypasses Vite file serving entirely
          const mime = getMimeType(resolved)
          patched = true
          return `const ${varName} = "data:${mime};base64,${resolvedFile.code}"`
        }
        return match // non-binary file, leave as-is
      }
      patched = true
      return `const ${varName} = "${PLACEHOLDER_IMG}"`
    })

    if (patched) {
      result[fp] = { ...(typeof file === 'object' ? file : {}), code: newCode }
      console.log('[Scaffolder] Inlined binary assets in', fp)
    }
  }

  // ── 6. INLINE CSS BINARY URLS ─────────────────────────────────────────
  // Replace url() references to binary files with inline data URLs
  const CSS_URL_RE = /url\(\s*['"]?([^'")\s]+\.(?:png|jpe?g|gif|webp|ico|bmp|avif|woff2?|ttf|eot|otf))['"]?\s*\)/g

  for (const [fp, file] of Object.entries(result)) {
    if (!/\.css$/.test(fp) || file?.binary) continue
    const code = typeof file === 'string' ? file : file?.code || ''
    let cssPatched = false

    const newCss = code.replace(CSS_URL_RE, (match, urlPath) => {
      let resolved = urlPath
      if (resolved.startsWith('@/')) {
        resolved = '/src/' + resolved.slice(2)
      } else if (resolved.startsWith('./') || resolved.startsWith('../')) {
        const dir = fp.substring(0, fp.lastIndexOf('/'))
        const segs = (dir + '/' + resolved).split('/')
        const parts = []
        for (const s of segs) {
          if (s === '..') parts.pop()
          else if (s !== '.' && s !== '') parts.push(s)
        }
        resolved = '/' + parts.join('/')
      }
      if (!resolved.startsWith('/')) resolved = '/' + resolved

      const resolvedFile = result[resolved]
      if (resolvedFile?.binary) {
        cssPatched = true
        const mime = getMimeType(resolved)
        return `url("data:${mime};base64,${resolvedFile.code}")`
      }
      return match
    })

    if (cssPatched) {
      result[fp] = { ...(typeof file === 'object' ? file : {}), code: newCss }
      console.log('[Scaffolder] Inlined CSS binary URLs in', fp)
    }
  }

  // ── 7. INJECT RUNTIME TRACKER ─────────────────────────────────────────
  // Inject the element selection tracker into index.html for design tool integration.
  // Modified for cross-origin: uses '*' for postMessage, skips origin check.
  {
    let wcTracker = runtimeTrackerScript

    // Force parentOrigin to '*' for cross-origin postMessage
    wcTracker = wcTracker.replace(
      `const parentOrigin = (window.location && window.location.origin && window.location.origin !== 'null')\n    ? window.location.origin\n    : '*';`,
      "const parentOrigin = '*';"
    )

    // Skip origin check on incoming messages (just check event.source)
    wcTracker = wcTracker.replace(
      "if (!isNullOrigin && event.origin !== window.location.origin) return;",
      "// origin check skipped for cross-origin WebContainer"
    )

    const indexHtml = result['/index.html']
    if (indexHtml) {
      const code = typeof indexHtml === 'string' ? indexHtml : indexHtml?.code || ''
      const scriptTag = `<script id="runtime-tracker">${wcTracker}</script>`
      const newCode = code.includes('</body>')
        ? code.replace('</body>', scriptTag + '</body>')
        : code + scriptTag
      result['/index.html'] = { ...(typeof indexHtml === 'object' ? indexHtml : {}), code: newCode }
      console.log('[Scaffolder] Injected runtime tracker into index.html')
    }
  }

  console.log('[Scaffolder] Done —', Object.keys(result).length, 'files ready')
  return result
}
