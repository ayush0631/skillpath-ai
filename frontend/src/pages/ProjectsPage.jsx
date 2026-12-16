import { useState, useEffect } from 'react'
import { FiBookmark, FiZap } from 'react-icons/fi'
import DashboardLayout from '../components/layout/DashboardLayout'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import Spinner from '../components/ui/Spinner'
import FilterBar from '../components/ui/FilterBar'
import api from '../utils/axios'
import { useGoal } from '../context/GoalContext'
import toast from 'react-hot-toast'

const difficultyVariant = { beginner: 'success', intermediate: 'warning', advanced: 'error' }

const projectKey = ({ title, description }) => JSON.stringify([title, description])

const ProjectCard = ({ project, onSave, status }) => (
  <div className="card card--hover" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Badge variant={difficultyVariant[project.difficulty] || 'neutral'}>{project.difficulty}</Badge>
      <button className="btn btn--ghost btn--sm" disabled={Boolean(status)}
        aria-label={status || 'Save project'} onClick={() => onSave(project)}>
        <FiBookmark /> {status}
      </button>
    </div>
    <h3 style={{ fontSize: 'var(--text-base)' }}>{project.title}</h3>
    <p style={{ fontSize: 'var(--text-sm)', flex: 1 }}>{project.description}</p>
    {project.techStack?.length > 0 && (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {project.techStack.map(t => <span key={t} className="badge badge--info">{t}</span>)}
      </div>
    )}
    {project.estimatedTime && (
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>⏱ {project.estimatedTime}</div>
    )}
  </div>
)

const filterOptions = [
  { value: 'all', label: 'All' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'saved', label: 'Saved' },
]

const validProject = project => typeof project?.title === 'string' &&
  typeof project.description === 'string' &&
  (project.difficulty == null || typeof project.difficulty === 'string') &&
  (project.estimatedTime == null || typeof project.estimatedTime === 'string') &&
  (project.techStack == null || (Array.isArray(project.techStack) && project.techStack.every(t => typeof t === 'string')))

const ProjectsPage = () => {
  const { activeRoadmapId, isLoading, error, refetch } = useGoal()
  const [filter, setFilter] = useState('all')
  const [bookmarks, setBookmarks] = useState({})
  const [savedLoading, setSavedLoading] = useState(true)
  const [savedError, setSavedError] = useState(false)
  const [suggestions, setSuggestions] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (isLoading || error) return
    const controller = new AbortController()
    api.get('/projects/recommendations', {
      signal: controller.signal,
      params: activeRoadmapId ? { roadmapId: activeRoadmapId } : {},
    }).then(({ data }) => {
      if (!Array.isArray(data.projects) || !data.projects.every(validProject)) throw new Error('Invalid projects')
      if (!controller.signal.aborted) setSuggestions({ id: activeRoadmapId, projects: data.projects })
    }).catch(() => {
      if (!controller.signal.aborted) setSuggestions({ id: activeRoadmapId, error: true })
    })
    return () => controller.abort()
  }, [activeRoadmapId, isLoading, error, attempt])

  useEffect(() => {
    const controller = new AbortController()
    api.get('/projects/saved', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return
      const saved = Object.fromEntries(data.projects.filter(validProject).map(p => [projectKey(p), p]))
      setBookmarks(current => ({ ...current, ...saved }))
      setSavedError(false)
    }).catch(() => {
      if (!controller.signal.aborted) setSavedError(true)
    }).finally(() => {
      if (!controller.signal.aborted) setSavedLoading(false)
    })
    return () => controller.abort()
  }, [attempt])

  const retry = () => {
    setSuggestions(null)
    setSavedLoading(true)
    setSavedError(false)
    setAttempt(n => n + 1)
    if (error) refetch()
  }

  const handleSave = async (project) => {
    const key = projectKey(project)
    setBookmarks(current => ({ ...current, [key]: 'Saving…' }))
    try {
      const { status } = await api.post('/projects/save', project)
      setBookmarks(current => ({ ...current, [key]: project }))
      toast.success(status === 201 ? 'Project saved!' : 'Already saved')
    } catch {
      setBookmarks(current => ({ ...current, [key]: undefined }))
      toast.error('Could not save project')
    }
  }

  const current = suggestions?.id === activeRoadmapId ? suggestions : null
  const projects = current?.projects || []
  const saved = Object.values(bookmarks).filter(validProject)
  const filtered = filter === 'saved' ? saved : filter === 'all' ? projects : projects.filter(p => p.difficulty === filter)

  return (
    <DashboardLayout>
      <div className="animate-fade-up">
        <div style={{ marginBottom: 'var(--space-8)' }}>
          <h1 style={{ fontSize: 'var(--text-3xl)', marginBottom: 'var(--space-2)' }}>
            Project <span className="gradient-text">Ideas</span>
          </h1>
          <p>AI-recommended projects matched to your skill level. Build a real portfolio.</p>
        </div>

        <div style={{ marginBottom: 'var(--space-6)' }}>
          <FilterBar options={filterOptions} active={filter} onChange={setFilter} />
        </div>

        {filter === 'saved' && savedLoading ? (
          <Spinner />
        ) : filter === 'saved' && savedError ? (
          <EmptyState title="Could not load saved projects" action={retry} actionLabel="Retry" />
        ) : filter !== 'saved' && (error || current?.error) ? (
          <EmptyState title="Could not load project ideas" action={retry} actionLabel="Retry" />
        ) : filter !== 'saved' && (isLoading || !current) ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <div style={{ textAlign: 'center' }}>
              <Spinner size={48} />
              <p style={{ marginTop: 'var(--space-4)', color: 'var(--color-text-secondary)' }}>
                <FiZap style={{ color: 'var(--color-primary)' }} /> AI is generating project ideas for you...
              </p>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState title={filter === 'saved' ? 'No saved projects yet' : 'No projects match this filter'}
            action={() => setFilter('all')} actionLabel="Show all projects" />
        ) : (
          <div className="grid-3">
            {filtered.map((p, i) => (
              <ProjectCard key={i} project={p} onSave={handleSave} status={bookmarks[projectKey(p)] === 'Saving…' ? 'Saving…' : bookmarks[projectKey(p)] && 'Saved'} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

export default ProjectsPage
