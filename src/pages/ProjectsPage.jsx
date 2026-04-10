import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { createProject, deleteProject, listProjects } from '../services/projects'
import { getRepoNameFromUrl, importGithubProject } from '../services/githubImport'
import './ProjectsPage.css'

function formatDate(value) {
  if (!value) return 'Unknown'
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(value))
  } catch {
    return value
  }
}

function ImportModal({ isOpen, onClose, onImport, isImporting, error }) {
  const [repoUrl, setRepoUrl] = useState('')
  const [ref, setRef] = useState('')
  const [subpath, setSubpath] = useState('')

  useEffect(() => {
    if (!isOpen) {
      setRepoUrl('')
      setRef('')
      setSubpath('')
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="projects-modal-backdrop" onClick={onClose}>
      <div className="projects-modal" onClick={(e) => e.stopPropagation()}>
        <div className="projects-modal-header">
          <h2>Import GitHub Repository</h2>
          <button className="projects-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            onImport({ repoUrl, ref, subpath })
          }}
          className="projects-modal-form"
        >
          <label>
            Repository URL
            <input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              required
              disabled={isImporting}
            />
          </label>

          <label>
            Branch / Tag / Commit (optional)
            <input
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="main"
              disabled={isImporting}
            />
          </label>

          <label>
            Subpath (optional)
            <input
              value={subpath}
              onChange={(e) => setSubpath(e.target.value)}
              placeholder="apps/web"
              disabled={isImporting}
            />
          </label>

          {error && (
            <div className="projects-error-block">
              <div>{error.message}</div>
              {error.details?.length > 0 && (
                <ul>
                  {error.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="projects-modal-actions">
            <button type="button" className="secondary" onClick={onClose} disabled={isImporting}>
              Cancel
            </button>
            <button type="submit" disabled={isImporting}>
              {isImporting ? 'Importing...' : 'Import'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function ProjectsPage() {
  const navigate = useNavigate()
  const { signOut, user, isGithubConnected, connectGithub, githubToken } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [isImportOpen, setIsImportOpen] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [importError, setImportError] = useState(null)

  const [isCreatingBlank, setIsCreatingBlank] = useState(false)

  const [repos, setRepos] = useState([])
  const [reposLoading, setReposLoading] = useState(false)
  const [repoSearch, setRepoSearch] = useState('')
  const [importingRepo, setImportingRepo] = useState(null)

  const headerSubtitle = useMemo(() => {
    if (!user?.email) return 'Manage and import your projects.'
    return `Signed in as ${user.email}`
  }, [user?.email])

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await listProjects()
      setProjects(data)
    } catch (err) {
      console.error('Failed to load projects:', err)
      setError(err.message || 'Failed to load projects.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Fetch GitHub repos when token is available
  useEffect(() => {
    if (!githubToken || !isGithubConnected()) return
    let cancelled = false
    const fetchRepos = async () => {
      setReposLoading(true)
      try {
        const res = await fetch('https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member', {
          headers: { Authorization: `token ${githubToken}` },
        })
        if (!res.ok) throw new Error('Failed to fetch repos')
        const data = await res.json()
        if (!cancelled) setRepos(data)
      } catch (err) {
        console.error('Failed to fetch GitHub repos:', err)
      } finally {
        if (!cancelled) setReposLoading(false)
      }
    }
    fetchRepos()
    return () => { cancelled = true }
  }, [githubToken])

  const handleImportRepo = async (repo) => {
    setImportingRepo(repo.id)
    setError('')
    try {
      const payload = await importGithubProject({ repoUrl: repo.html_url, githubToken })
      const project = await createProject({
        name: repo.name,
        source_type: 'github',
        github_repo_url: repo.html_url,
        source_payload: payload,
        snapshot: null,
      })
      navigate(`/app/${project.id}`)
    } catch (err) {
      console.error('Failed to import repo:', err)
      setError(err.message || 'Failed to import repo.')
    } finally {
      setImportingRepo(null)
    }
  }

  const filteredRepos = repos.filter((r) =>
    r.full_name.toLowerCase().includes(repoSearch.toLowerCase())
  )

  const handleCreateBlank = async () => {
    setIsCreatingBlank(true)
    setError('')
    try {
      const now = new Date()
      const project = await createProject({
        name: `Blank Project ${now.toLocaleDateString()}`,
        source_type: 'blank',
        snapshot: null,
      })
      navigate(`/app/${project.id}`)
    } catch (err) {
      console.error('Failed to create project:', err)
      setError(err.message || 'Failed to create project.')
    } finally {
      setIsCreatingBlank(false)
    }
  }

  const handleImport = async ({ repoUrl, ref, subpath }) => {
    setIsImporting(true)
    setImportError(null)

    try {
      const payload = await importGithubProject({ repoUrl, ref, subpath, githubToken })

      const project = await createProject({
        name: getRepoNameFromUrl(repoUrl),
        source_type: 'github',
        github_repo_url: payload.repo?.htmlUrl || repoUrl,
        source_payload: payload,
        snapshot: null,
      })

      setIsImportOpen(false)
      navigate(`/app/${project.id}`)
    } catch (err) {
      console.error('Failed to import project:', err)
      setImportError(err)
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <div className="projects-page">
      <header className="projects-header">
        <div>
          <h1>Projects</h1>
          <p>{headerSubtitle}</p>
        </div>
        <div className="projects-header-actions">
          {isGithubConnected() && githubToken ? (
            <button className="github-connected" disabled>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
              GitHub Connected
            </button>
          ) : (
            <button className="github-connect" onClick={connectGithub}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
              Connect GitHub
            </button>
          )}
          <button className="secondary" onClick={handleCreateBlank} disabled={isCreatingBlank}>
            {isCreatingBlank ? 'Creating...' : 'New Blank Project'}
          </button>
          <button onClick={() => setIsImportOpen(true)}>Import GitHub Repo</button>
          <button className="secondary" onClick={signOut}>Sign out</button>
        </div>
      </header>

      {error && <div className="projects-error-inline">{error}</div>}

      <main className="projects-grid">
        {loading && <div className="projects-state">Loading projects...</div>}
        {!loading && projects.length === 0 && (
          <div className="projects-state">No projects yet. Import a repo or create a blank project.</div>
        )}

        {!loading && projects.map((project) => (
          <article className="project-card" key={project.id}>
            <div className="project-card-top">
              <h3>{project.name}</h3>
              <span className={`source-badge source-${project.source_type || 'blank'}`}>
                {project.source_type || 'blank'}
              </span>
            </div>

            {project.github_repo_url && (
              <a
                className="project-repo-link"
                href={project.github_repo_url}
                target="_blank"
                rel="noreferrer"
              >
                {project.github_repo_url}
              </a>
            )}

            <div className="project-meta">Updated {formatDate(project.updated_at || project.created_at)}</div>
            <div className="project-card-actions">
              <button onClick={() => navigate(`/app/${project.id}`)}>Open Project</button>
              <button
                className="delete-btn"
                onClick={async () => {
                  try {
                    await deleteProject(project.id)
                    setProjects((prev) => prev.filter((p) => p.id !== project.id))
                  } catch (err) {
                    console.error('Failed to delete project:', err)
                    setError(err.message || 'Failed to delete project.')
                  }
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </main>

      {isGithubConnected() && githubToken && (
        <section className="github-repos-section">
          <div className="github-repos-header">
            <h2>Your GitHub Repos</h2>
            <input
              className="github-repos-search"
              type="text"
              placeholder="Search repos..."
              value={repoSearch}
              onChange={(e) => setRepoSearch(e.target.value)}
            />
          </div>
          {reposLoading && <div className="projects-state">Loading repos...</div>}
          {!reposLoading && filteredRepos.length === 0 && (
            <div className="projects-state">
              {repos.length === 0 ? 'No repos found.' : 'No repos match your search.'}
            </div>
          )}
          <div className="github-repos-grid">
            {filteredRepos.map((repo) => (
              <article className="repo-card" key={repo.id}>
                <div className="repo-card-top">
                  <h3>{repo.name}</h3>
                  {repo.private && <span className="source-badge repo-private">private</span>}
                </div>
                {repo.description && <p className="repo-desc">{repo.description}</p>}
                <div className="repo-card-meta">
                  <span>{repo.full_name}</span>
                  {repo.language && <span className="repo-lang">{repo.language}</span>}
                </div>
                <button
                  onClick={() => handleImportRepo(repo)}
                  disabled={importingRepo === repo.id}
                >
                  {importingRepo === repo.id ? 'Importing...' : 'Import'}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      <ImportModal
        isOpen={isImportOpen}
        onClose={() => {
          if (!isImporting) {
            setIsImportOpen(false)
            setImportError(null)
          }
        }}
        onImport={handleImport}
        isImporting={isImporting}
        error={importError}
      />
    </div>
  )
}

export default ProjectsPage
