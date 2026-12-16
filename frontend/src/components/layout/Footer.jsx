import { Link } from 'react-router-dom'
import { FiGithub } from 'react-icons/fi'

const Footer = () => (
  <footer style={{
    background: 'var(--color-bg-secondary)',
    borderTop: '1px solid var(--color-border)',
    padding: 'var(--space-12) 0 var(--space-8)'
  }}>
    <div className="container">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-10)', marginBottom: 'var(--space-10)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 'var(--text-xl)', marginBottom: 'var(--space-3)' }}>
            <img src="/logo.svg" alt="logo" width={32} height={32} />
            <span>SkillPath <span className="gradient-text">AI</span></span>
          </div>
          <p style={{ fontSize: 'var(--text-sm)' }}>AI-powered personalized learning for every student.</p>
        </div>
        <div>
          <h4 style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Platform</h4>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {['/', '/about', '/login', '/register'].map((path, i) => (
              <li key={i}><Link to={path} style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', transition: 'var(--transition)' }}
                onMouseOver={e => e.target.style.color = 'var(--color-text)'}
                onMouseOut={e => e.target.style.color = 'var(--color-text-secondary)'}>
                {['Home', 'About', 'Login', 'Register'][i]}
              </Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>HOW IT WORKS</h4>
          <p style={{ fontSize: 'var(--text-sm)', lineHeight: 1.7 }}>Choose a skill you want to learn. Follow a roadmap at your own pace and put each topic into practice with a project.</p>
        </div>
      </div>
      <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--space-6)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
        <p style={{ fontSize: 'var(--text-sm)' }}>© 2026 SkillPath AI. Built with ❤️ by Ayush Singh</p>
        <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
          <a href="https://github.com/ayush0631" aria-label="SkillPath on GitHub"
            style={{ color: 'var(--color-text-secondary)', fontSize: '1.2rem', transition: 'var(--transition)' }}>
            <FiGithub />
          </a>
        </div>
      </div>
    </div>
  </footer>
)

export default Footer
