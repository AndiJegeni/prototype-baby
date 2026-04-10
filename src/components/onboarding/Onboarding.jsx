import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import './Onboarding.css'

export function Onboarding() {
  const { updateApiKeys, completeOnboarding } = useAuth()
  const [step, setStep] = useState(1) // 1: welcome, 2: api keys
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // API key states
  const [anthropicKey, setAnthropicKey] = useState('')
  const [openaiKey, setOpenaiKey] = useState('')
  const [googleKey, setGoogleKey] = useState('')

  const handleContinue = () => {
    setStep(2)
  }

  const handleSkip = async () => {
    setIsLoading(true)
    try {
      await completeOnboarding()
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  const handleStartMaking = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Save any provided API keys
      const keys = {}
      if (anthropicKey.trim()) keys.anthropic = anthropicKey.trim()
      if (openaiKey.trim()) keys.openai = openaiKey.trim()
      if (googleKey.trim()) keys.google = googleKey.trim()

      if (Object.keys(keys).length > 0) {
        await updateApiKeys(keys)
      }

      await completeOnboarding()
    } catch (err) {
      setError(err.message || 'Failed to save API keys')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="onboarding-page">
      <div className="onboarding-content">
        {/* Progress indicators */}
        <div className="onboarding-progress">
          <div className={`onboarding-progress-line ${step >= 1 ? 'active' : ''}`} />
          <div className={`onboarding-progress-line ${step >= 2 ? 'active' : ''}`} />
        </div>

        {/* Step 1: Welcome */}
        {step === 1 && (
          <>
            <h1 className="onboarding-title">Welcome to Prototype</h1>

            <p className="onboarding-description">
              We are currently in beta. Feel free to send any feedback to andi.jegeni@gmail.com or @andiify on Twitter.
            </p>

            {error && <div className="onboarding-error">{error}</div>}

            <div className="onboarding-actions">
              <button
                type="button"
                className="onboarding-btn-primary"
                onClick={handleContinue}
                disabled={isLoading}
              >
                Continue
              </button>
              <button
                type="button"
                className="onboarding-btn-secondary"
                onClick={handleSkip}
                disabled={isLoading}
              >
                Skip Onboarding
              </button>
            </div>
          </>
        )}

        {/* Step 2: API Keys */}
        {step === 2 && (
          <>
            <h1 className="onboarding-title">Add your API keys</h1>

            <div className="onboarding-form">
              <div className="onboarding-field">
                <label>Anthropic</label>
                <input
                  type="password"
                  value={anthropicKey}
                  onChange={(e) => setAnthropicKey(e.target.value)}
                  placeholder="sk-ant-...."
                  disabled={isLoading}
                />
              </div>

              <div className="onboarding-field">
                <label>OpenAI</label>
                <input
                  type="password"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="sk-..."
                  disabled={isLoading}
                />
              </div>

              <div className="onboarding-field">
                <label>Google</label>
                <input
                  type="password"
                  value={googleKey}
                  onChange={(e) => setGoogleKey(e.target.value)}
                  placeholder="sk-..."
                  disabled={isLoading}
                />
              </div>
            </div>

            {error && <div className="onboarding-error">{error}</div>}

            <div className="onboarding-actions">
              <button
                type="button"
                className="onboarding-btn-primary"
                onClick={handleStartMaking}
                disabled={isLoading}
              >
                {isLoading ? 'Loading...' : 'Start Making'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
