import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

const AboutPage = () => (
  <div>
    <Navbar />
    <main>
      <section style={{ padding: 'var(--space-20) 0', background: 'radial-gradient(ellipse at 50% 0%, rgba(108,99,255,0.1) 0%, transparent 60%)' }}>
        <div className="container" style={{ maxWidth: 800, textAlign: 'center' }}>
          <h1 style={{ marginBottom: 'var(--space-6)' }}>About <span className="gradient-text">SkillPath AI</span></h1>
          <p style={{ fontSize: 'var(--text-lg)', lineHeight: 1.8, marginBottom: 'var(--space-8)' }}>
            When you start learning a technical skill, it can be hard to decide what to study next. SkillPath AI turns your learning goal into a roadmap and gives you a place to practice each topic.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: 900 }}>
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div>
              <h2 style={{ marginBottom: 'var(--space-4)' }}>Build your roadmap</h2>
                <p style={{ lineHeight: 1.9, marginBottom: 'var(--space-6)' }}>
                  Choose a goal, your current level, and the time you can study each week. For example, a beginner with five hours a week can choose Web Development and get a roadmap broken into topics to work through in order.
                </p>
                <h2 style={{ marginBottom: 'var(--space-4)' }}>Track each goal separately</h2>
                <p style={{ lineHeight: 1.9 }}>
                  Each goal has its own roadmap. Mark a topic complete when you finish it, then check your dashboard to see how far you have come. You can switch goals and pick up each one where you left off.
                </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {[
                { emoji: '📖', title: 'Lessons and quizzes', desc: 'Open a lesson from a roadmap step, then take its quiz to check what you understood.' },
                { emoji: '💬', title: 'AI chat', desc: 'Ask for another explanation or a worked example when a concept feels unclear.' },
                { emoji: '📚', title: 'Learning resources', desc: 'Search by topic and filter for articles, videos, courses, or documentation.' },
                { emoji: '🛠️', title: 'Project ideas', desc: 'Explore projects for your goal and experience level. Bookmark the ones you want to try.' },
              ].map(({ emoji, title, desc }) => (
                <div key={title} className="card" style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '1.5rem' }}>{emoji}</span>
                  <div>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>{title}</div>
                    <p style={{ fontSize: 'var(--text-sm)' }}>{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 'var(--space-16)', padding: 'var(--space-10)', background: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--color-border)', textAlign: 'center' }}>
            <h2 style={{ marginBottom: 'var(--space-4)' }}>Tech Stack</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', justifyContent: 'center' }}>
              {['MongoDB', 'Express.js', 'React.js', 'Node.js', 'Groq AI', 'JWT Auth', 'Vercel', 'Render'].map(tech => (
                <span key={tech} className="badge badge--primary" style={{ padding: '8px 16px', fontSize: 'var(--text-sm)' }}>{tech}</span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
    <Footer />
  </div>
)

export default AboutPage
