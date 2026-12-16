import { useState, useEffect, useRef } from 'react'
import api from '../utils/axios'
import { FiRefreshCw, FiCheck } from 'react-icons/fi'
import DashboardLayout from '../components/layout/DashboardLayout'
import ProgressBar from '../components/ui/ProgressBar'
import Badge from '../components/ui/Badge'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import useRoadmap from '../hooks/useRoadmap'
import { useGoal } from '../context/GoalContext'
import { getLevelColor } from '../utils/helpers'
import toast from 'react-hot-toast'
import LessonModal from '../components/learning/LessonModal'
import QuizModal from '../components/learning/QuizModal'

const RoadmapPage = () => {
  const { activeRoadmapId } = useGoal()
  return <RoadmapView key={activeRoadmapId} />
}

const RoadmapView = () => {
  const { roadmap, progress, isLoading, error, retry, markStep, regenerate } = useRoadmap()
  const [updating, setUpdating] = useState([])
  const [regen, setRegen] = useState(false)

  const [activity, setActivity] = useState(null)
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])

  const handleToggle = async (stepNumber, currentCompleted) => {
    setUpdating(prev => [...prev, stepNumber])
    try {
      await markStep(stepNumber, !currentCompleted)
      toast.success(!currentCompleted ? '✅ Step completed!' : 'Step marked incomplete')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update step')
    } finally {
      setUpdating(prev => prev.filter(n => n !== stepNumber))
    }
  }

  const handleRegenerate = async () => {
    if (!confirm('Replace this roadmap and reset its progress?')) return
    setRegen(true)
    try {
      await regenerate()
      toast.success('🎉 New roadmap generated!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to regenerate')
    } finally {
      setRegen(false)
    }
  }

  const loadActivity = async (type, step) => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setActivity({ type, step, loading: true })
    try {
      const { data } = await api.post('/learning/' + type, {
        topic: step.title, description: step.description,
      }, { signal: controller.signal })
      if (controller.signal.aborted) return
      const content = data[type]
      if (type === 'quiz' && (!Array.isArray(content) || content.length !== 5)) {
        throw new Error('Incomplete quiz')
      }
      setActivity({ type, step, content })
    } catch {
      if (controller.signal.aborted) return
      setActivity(null)
      toast.error('Could not load the ' + type + '. Please try again.')
    }
  }

  if (isLoading) return (
    <DashboardLayout>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <Spinner size={48} />
      </div>
    </DashboardLayout>
  )

  if (error) return (
    <DashboardLayout>
      <EmptyState title={error} action={retry} actionLabel="Retry" />
    </DashboardLayout>
  )

  if (!roadmap) return (
    <DashboardLayout>
      <EmptyState icon="🗺️" title="No Roadmap Found" text="Complete onboarding to generate your AI-powered roadmap." action={() => window.location.href = '/onboarding'} actionLabel="Generate Roadmap" />
    </DashboardLayout>
  )

  const pct = progress?.percentComplete || 0
  const completedSet = new Set(progress?.completedSteps || [])

  return (
    <DashboardLayout>
      <div className="animate-fade-up">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 'var(--space-6)', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
          <div>
            <h1 style={{ fontSize: 'var(--text-3xl)', marginBottom: 'var(--space-2)' }}>
              Your <span className="gradient-text">Roadmap</span>
            </h1>
            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontWeight: 600, color: 'var(--color-text-secondary)' }}>{roadmap.goal}</span>
              <Badge variant={getLevelColor(roadmap.level)}>{roadmap.level}</Badge>
              {roadmap.aiGenerated && <Badge variant="primary">✨ AI Generated</Badge>}
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={handleRegenerate} isLoading={regen} disabled={Boolean(updating.length || activity)}>
            <FiRefreshCw /> Regenerate
          </Button>
        </div>

        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
            <span style={{ fontWeight: 600 }}>Overall Progress</span>
            <span style={{ color: 'var(--color-accent)', fontWeight: 700 }}>{Math.round(pct)}%</span>
          </div>
          <ProgressBar value={pct} height={10} />
          <p style={{ marginTop: 'var(--space-3)', fontSize: 'var(--text-sm)' }}>
            {completedSet.size} of {roadmap.steps.length} steps completed
            {roadmap.estimatedDuration && ` · Est. ${roadmap.estimatedDuration}`}
          </p>
        </div>

        <div className="roadmap-timeline">
          {roadmap.steps.map((step) => {
            const done = completedSet.has(step.stepNumber)
            return (
              <div key={step.stepNumber} className={`roadmap-step ${done ? 'roadmap-step--completed' : ''}`}>
                <div className="roadmap-step__number">{done ? <FiCheck /> : step.stepNumber}</div>
                <div className="roadmap-step__body">
                  <div className="roadmap-step__title" style={{ textDecoration: done ? 'line-through' : 'none', color: done ? 'var(--color-text-secondary)' : 'var(--color-text)' }}>
                    {step.title}
                  </div>
                  <div className="roadmap-step__desc">{step.description}</div>
                  <div className="roadmap-step__meta">
                    <Badge variant="neutral">⏱ {step.duration}</Badge>
                    {step.resources?.map((r, i) => (
                      <Badge key={i} variant="info">{r}</Badge>
                    ))}
                    <label className="roadmap-step__checkbox">
                      {updating.includes(step.stepNumber)
                        ? <Spinner size={18} />
                        : <input type="checkbox" disabled={regen} checked={done} onChange={() => handleToggle(step.stepNumber, done)} />
                      }
                      {done ? 'Completed' : 'Mark done'}
                    </label>
                  </div>
                  {!done && (
                    <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
                      <Button variant="secondary" size="sm" disabled={regen} onClick={() => loadActivity('lesson', step)} isLoading={activity?.type === 'lesson' && activity.step === step && activity.loading}>
                        📖 Learn Now
                      </Button>
                      <Button variant="ghost" size="sm" disabled={regen} onClick={() => loadActivity('quiz', step)} isLoading={activity?.type === 'quiz' && activity.step === step && activity.loading}>
                        🧠 Test Knowledge
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {activity?.type === 'lesson' && !activity.loading && (
          <LessonModal isOpen onClose={() => setActivity(null)} topic={activity.step.title} lesson={activity.content} />
        )}
        {activity?.type === 'quiz' && !activity.loading && (
          <QuizModal isOpen onClose={() => setActivity(null)} topic={activity.step.title}
            quiz={activity.content} onPass={() => handleToggle(activity.step.stepNumber, false)} />
        )}
      </div>
    </DashboardLayout>
  )
}

export default RoadmapPage
