import { createContext, useContext } from 'react'

const AuthContext = createContext(null)

const mockUser = { id: 'local-user', email: 'user@prototype.local' }
const mockProfile = { id: 'local-user', onboarding_completed: true }

export function AuthProvider({ children }) {
  return (
    <AuthContext.Provider value={{
      user: mockUser,
      profile: mockProfile,
      session: { user: mockUser, access_token: 'local-token' },
      loading: false,
      error: null,
      isGithubConnected: () => false,
      getGithubToken: () => null,
      connectGithub: () => {},
      signOut: () => {},
      updateApiKey: () => {},
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  return ctx || {
    user: mockUser,
    profile: mockProfile,
    session: null,
    loading: false,
    error: null,
    isGithubConnected: () => false,
    getGithubToken: () => null,
    connectGithub: () => {},
    signOut: () => {},
    updateApiKey: () => {},
  }
}
