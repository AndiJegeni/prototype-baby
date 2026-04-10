import { Link } from 'react-router-dom'
import './LandingPage.css'

export function LandingPage() {
  return (
    <div className="landing-page">
      <div className="landing-content">
        <h1 className="landing-title">
          <span className="landing-prototype">Prototype</span>
          <span className="landing-beta">Beta</span>
        </h1>
        <Link to="/projects" className="landing-cta">
          Try Now
        </Link>
      </div>
    </div>
  )
}
