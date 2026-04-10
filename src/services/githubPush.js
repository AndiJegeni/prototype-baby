import { supabase } from '../lib/supabase'

export async function pushToGithub({ owner, repo, branch, baseBranch, createBranch, commitMessage, changes, githubToken }) {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session?.access_token) {
    throw new Error('You must be logged in to push changes.')
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const response = await fetch(`${supabaseUrl}/functions/v1/github-push`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({
      owner,
      repo,
      branch,
      baseBranch: baseBranch || undefined,
      createBranch: createBranch || false,
      commitMessage,
      githubToken,
      changes,
    }),
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const message = payload?.message || payload?.error || 'Failed to push changes.'
    const error = new Error(message)
    error.code = payload?.errorCode || 'PUSH_FAILED'
    error.details = payload?.details || []
    throw error
  }

  return payload
}
