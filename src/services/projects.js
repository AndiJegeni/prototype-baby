// Stub project service (no backend)
export const getProject = async (id) => ({
  id,
  name: 'Prototype',
  source_type: 'blank',
  snapshot: null,
})

export const updateProject = async (id, patch) => ({ id, ...patch })
export const listProjects = async () => []
export const createProject = async (data) => ({ id: 'local', ...data })
export const deleteProject = async () => {}
