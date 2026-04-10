import { WebContainer } from '@webcontainer/api'

let _instance = null
let _bootPromise = null

/**
 * Get or boot the singleton WebContainer instance (one per browser tab).
 */
export async function getWebContainer() {
  if (_instance) return _instance
  if (_bootPromise) return _bootPromise

  // Browser check — WebContainers only work in Chromium
  const isChromium = !!window.chrome
  console.log('[WebContainer] Browser check — Chromium:', isChromium, '| crossOriginIsolated:', self.crossOriginIsolated)
  if (!isChromium) {
    throw new Error('WebContainers require a Chromium-based browser (Chrome, Edge, Brave). Safari and Firefox are not supported.')
  }

  console.log('[WebContainer] Calling boot({ coep: "credentialless" })...')
  _bootPromise = WebContainer.boot({ coep: 'credentialless' })
  _instance = await _bootPromise
  console.log('[WebContainer] Boot complete!')
  _bootPromise = null
  return _instance
}

/**
 * Decode a base64 string to Uint8Array (for binary files).
 */
function base64ToUint8Array(base64) {
  const binaryString = atob(base64)
  const bytes = new Uint8Array(binaryString.length)
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i)
  }
  return bytes
}

/**
 * Convert a flat files object { "/src/App.tsx": { code: "..." } }
 * to WebContainer's nested tree format.
 * Binary files (binary: true) are decoded from base64 to Uint8Array.
 */
function filesToTree(files) {
  const tree = {}

  for (const [filePath, value] of Object.entries(files)) {
    const isBinary = value?.binary === true
    const content = isBinary
      ? base64ToUint8Array(value.code)
      : (typeof value === 'string' ? value : value?.code || '')
    const parts = filePath.replace(/^\//, '').split('/')
    let current = tree

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      if (i === parts.length - 1) {
        // leaf — file
        current[part] = { file: { contents: content } }
      } else {
        // intermediate — directory
        if (!current[part]) {
          current[part] = { directory: {} }
        }
        current = current[part].directory
      }
    }
  }

  return tree
}

/**
 * Mount a project's files into the WebContainer.
 */
export async function mountProject(files) {
  const wc = await getWebContainer()

  // DIAGNOSTIC: verify binary file decode
  const binaryEntries = Object.entries(files).filter(([, v]) => v?.binary)
  if (binaryEntries.length > 0) {
    const sample = binaryEntries[0]
    const decoded = base64ToUint8Array(sample[1].code)
    console.log('[WebContainer] DIAG: Binary sample:', sample[0], '| base64 len:', sample[1].code.length, '| decoded bytes:', decoded.length, '| first 4 bytes:', Array.from(decoded.slice(0, 4)))
    // PNG magic bytes: [137, 80, 78, 71] = \x89PNG
    // JPEG magic bytes: [255, 216, 255] = \xFF\xD8\xFF
    // OTF magic bytes: [0, 1, 0, 0] or [79, 84, 84, 79] = OTTO
  }

  const tree = filesToTree(files)
  console.log('[WebContainer] Mounting', Object.keys(files).length, 'files...')
  await wc.mount(tree)
  console.log('[WebContainer] Mount complete!')

  // DIAGNOSTIC: read back a binary file to verify it was mounted correctly
  if (binaryEntries.length > 0) {
    try {
      const testPath = binaryEntries.find(([p]) => /\.png$/.test(p))?.[0] || binaryEntries[0][0]
      const normalizedPath = testPath.replace(/^\//, '')
      const readBack = await wc.fs.readFile(normalizedPath)
      console.log('[WebContainer] DIAG readback:', normalizedPath, '| type:', typeof readBack, '| length:', readBack?.length || readBack?.byteLength, '| first 4:', readBack ? Array.from(new Uint8Array(readBack.buffer || readBack).slice(0, 4)) : 'null')
    } catch (e) {
      console.log('[WebContainer] DIAG readback error:', e.message)
    }
  }

  return wc
}

/**
 * Run `npm install` then `npm run dev` and return the preview URL.
 * Calls `onStatus(message)` with progress updates.
 */
export async function startDevServer(onStatus) {
  const wc = await getWebContainer()

  // npm install
  console.log('[WebContainer] Starting npm install...')
  onStatus?.('Installing dependencies...')
  const installProcess = await wc.spawn('npm', ['install'])

  // Pipe install output to console for debugging
  installProcess.output.pipeTo(new WritableStream({
    write(chunk) { console.log('[npm install]', chunk) }
  }))

  const installExitCode = await installProcess.exit
  console.log('[WebContainer] npm install exited with code', installExitCode)
  if (installExitCode !== 0) {
    const msg = installExitCode === 4294967294
      ? 'npm install failed — no package.json found in project'
      : `npm install failed with exit code ${installExitCode}`
    throw new Error(msg)
  }

  // Detect which script to run
  const pkgRaw = await wc.fs.readFile('package.json', 'utf-8')
  const pkg = JSON.parse(pkgRaw)
  const script = pkg.scripts?.dev ? 'dev' : pkg.scripts?.start ? 'start' : 'dev'

  console.log('[WebContainer] Starting npm run', script, '...')
  onStatus?.(`Starting dev server...`)
  const devProcess = await wc.spawn('npm', ['run', script])

  devProcess.output.pipeTo(new WritableStream({
    write(chunk) { console.log('[npm dev]', chunk) }
  }))

  // Wait for server-ready event
  console.log('[WebContainer] Waiting for server-ready...')
  return new Promise((resolve) => {
    wc.on('server-ready', (_port, url) => {
      console.log('[WebContainer] Server ready on port', _port, 'url:', url)
      onStatus?.('Ready')
      resolve(url)
    })
  })
}

/**
 * Write a single file — Vite HMR will pick up the change.
 */
export async function writeFile(path, content) {
  const wc = await getWebContainer()
  const normalizedPath = path.replace(/^\//, '')
  await wc.fs.writeFile(normalizedPath, content)
}
