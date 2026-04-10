import { supabase } from '../lib/supabase'

const GITHUB_HOSTS = new Set(['github.com', 'www.github.com'])

function ensurePublicGithubUrl(url) {
  if (typeof url === 'string' && url.trim().startsWith('git@')) {
    throw new Error('Authenticated/private GitHub URL formats are not supported in v1.')
  }

  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new Error('Enter a valid GitHub repository URL.')
  }

  if (!GITHUB_HOSTS.has(parsed.hostname)) {
    throw new Error('Only github.com repository URLs are supported.')
  }

  const path = parsed.pathname.replace(/\/+$/, '')
  const parts = path.split('/').filter(Boolean)
  if (parts.length < 2) {
    throw new Error('Repository URL must look like https://github.com/owner/repo')
  }

  const owner = parts[0]
  const repo = parts[1].replace(/\.git$/, '')
  if (!owner || !repo) {
    throw new Error('Repository URL is missing owner or repo name.')
  }

  if (parsed.username || parsed.password) {
    throw new Error('Authenticated/private GitHub URL formats are not supported in v1.')
  }

  return `${parsed.protocol}//${parsed.hostname}/${owner}/${repo}`
}

export async function importGithubProject({ repoUrl, ref, subpath, githubToken }) {
  const normalizedRepoUrl = ensurePublicGithubUrl(repoUrl)

  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session?.access_token) {
    throw new Error('You must be logged in to import a repository.')
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const response = await fetch(`${supabaseUrl}/functions/v1/github-import`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({
      repoUrl: normalizedRepoUrl,
      ref: ref || undefined,
      subpath: subpath || undefined,
      githubToken: githubToken || undefined,
    }),
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const message = payload?.message || payload?.error || 'Failed to import repository.'
    const error = new Error(message)
    error.code = payload?.errorCode || 'FETCH_FAILED'
    error.details = payload?.details || []
    throw error
  }

  return payload
}

export function getRepoNameFromUrl(url) {
  try {
    const parsed = new URL(url)
    const parts = parsed.pathname.split('/').filter(Boolean)
    if (parts.length < 2) return 'Imported Project'
    return parts[1].replace(/\.git$/, '')
  } catch {
    return 'Imported Project'
  }
}
