// Stub supabase client (no backend in standalone mode)
export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: { access_token: 'local' } } }),
    getUser: async () => ({ data: { user: { id: 'local-user' } } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
  },
  from: () => ({
    select: () => ({ data: [], error: null, single: () => ({ data: null, error: null }) }),
    insert: () => ({ select: () => ({ single: () => ({ data: null, error: null }) }) }),
    update: () => ({ eq: () => ({ select: () => ({ single: () => ({ data: null, error: null }) }) }) }),
    delete: () => ({ eq: () => ({ error: null }) }),
  }),
}

export const getSession = async () => ({ access_token: 'local' })
export const getUser = async () => ({ id: 'local-user' })
