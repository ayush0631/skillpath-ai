import { useEffect, useState } from 'react'
import { FiMenu } from 'react-icons/fi'
import Sidebar from './Sidebar'
import GoalSwitcher from './GoalSwitcher'

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!sidebarOpen) return
    const onKeyDown = (e) => { if (e.key === 'Escape') setSidebarOpen(false) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sidebarOpen])

  return (
    <div className="dashboard-layout">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      <main className="dashboard-main">
        <div className="mobile-topbar">
          <button className="mobile-topbar__btn" onClick={() => setSidebarOpen(true)}
            aria-label="Open menu" aria-expanded={sidebarOpen}>
            <FiMenu />
          </button>
          <span className="mobile-topbar__brand"><img src="/logo.svg" alt="logo" width={32} height={32} /> SkillPath <span className="gradient-text">AI</span></span>
        </div>
        <GoalSwitcher />
        {children}
      </main>
    </div>
  )
}

export default DashboardLayout