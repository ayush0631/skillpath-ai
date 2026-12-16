import { useState, useEffect, useRef } from 'react'
import api from '../utils/axios'
import { useGoal } from '../context/GoalContext'

const useRoadmap = () => {
  const { activeRoadmapId: id, isLoading, error, invalidRoute, refetch } = useGoal()
  const [view, setView] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const change = useRef(0)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([
      api.get('/roadmaps/' + id, { signal }),
      api.get('/progress/' + id, { signal }),
    ]).then(([plan, status]) => {
      if (signal.aborted) return
      const { roadmap } = plan.data
      const { progress } = status.data
      if (roadmap?._id !== id || !progress || (progress.roadmap && progress.roadmap !== id)) {
        throw new Error('Goal mismatch')
      }
      setView({ id, attempt, roadmap, progress })
    }).catch(() => {
      if (!signal.aborted) setView({ id, attempt, error: 'Could not load your roadmap and progress.' })
    })
    return () => controller.abort()
  }, [id, attempt])

  const current = view?.id === id && view.attempt === attempt ? view : null
  const retry = () => error || invalidRoute ? refetch() : setAttempt(n => n + 1)

  const markStep = async (stepNumber, completed) => {
    const order = ++change.current
    const { data } = await api.put('/progress/step', {
      roadmapId: id, stepNumber, completed, revision: current.roadmap.__v,
    })
    setView(prev => {
      if (prev?.roadmap !== current.roadmap) return prev
      const newer = data.progress.__v != null && prev.progress.__v != null
        ? data.progress.__v >= prev.progress.__v
        : order >= (prev.order || 0)
      return newer ? { ...prev, progress: data.progress, order } : prev
    })
  }

  const regenerate = async () => {
    const { data } = await api.post('/roadmaps/regenerate', { roadmapId: id, revision: current.roadmap.__v })
    setView(prev => prev?.roadmap === current.roadmap ? { ...prev, ...data } : prev)
  }

  return {
    roadmap: current?.roadmap,
    progress: current?.progress,
    isLoading: isLoading || Boolean(id && !current && !error),
    error: error ? 'Could not load your goals.' : invalidRoute ? 'This goal is no longer available.' : current?.error,
    retry, markStep, regenerate,
  }
}

export default useRoadmap
