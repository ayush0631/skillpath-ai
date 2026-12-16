import { useState, useEffect, useCallback, useRef } from 'react'
import { useMatch, useNavigate } from 'react-router-dom'
import { preferences } from '../utils/storage'
import api from '../utils/axios'
import { useAuth } from './AuthContext'

import { GoalContext } from './GoalContext'

const storageKey = userId => 'skillpath_active_goal_' + userId

export const GoalProvider = ({ children }) => {
  const { user } = useAuth()
  return <Goals key={user?._id} userId={user?._id}>{children}</Goals>
}

const Goals = ({ userId, children }) => {
  const key = storageKey(userId)
  const [roadmaps, setRoadmaps] = useState([])
  const [selected, setSelected] = useState(() => preferences.getItem(key))
  const [isLoading, setIsLoading] = useState(Boolean(userId))
  const [error, setError] = useState(false)
  const route = useMatch('/roadmap/:roadmapId')
  const navigate = useNavigate()
  const request = useRef(null)

  const fetchRoadmaps = useCallback(() => {
    if (!userId) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    return api.get('/roadmaps', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return
      setRoadmaps(data.roadmaps)
      setError(false)
    }).catch(() => {
      if (!controller.signal.aborted) setError(true)
    }).finally(() => {
      if (!controller.signal.aborted) setIsLoading(false)
    })
  }, [userId])

  useEffect(() => {
    fetchRoadmaps()
    return () => request.current?.abort()
  }, [fetchRoadmaps])

  const routeId = route?.params.roadmapId
  if (routeId && selected !== routeId && roadmaps.some(r => r._id === routeId)) {
    setSelected(routeId)
  }
  const activeRoadmap = roadmaps.find(r => r._id === (routeId || selected)) ||
    (route ? null : roadmaps[0])
  const activeRoadmapId = activeRoadmap?._id || null
  const invalidRoute = Boolean(route && !isLoading && !activeRoadmap)

  useEffect(() => {
    if (activeRoadmapId) preferences.setItem(key, activeRoadmapId)
  }, [key, activeRoadmapId])

  const setActiveGoal = id => {
    setSelected(id)
    if (route) navigate(id ? '/roadmap/' + id : '/roadmap', { replace: true })
  }

  const deleteGoal = async id => {
    await api.delete('/roadmaps/' + id)
    const remaining = roadmaps.filter(r => r._id !== id)
    setRoadmaps(remaining)
    if (activeRoadmapId === id) setActiveGoal(remaining[0]?._id || null)
    if (!remaining.length) preferences.removeItem(key)
  }

  return (
    <GoalContext.Provider value={{
      roadmaps, activeRoadmapId, activeRoadmap, setActiveGoal, deleteGoal,
      isLoading, error, invalidRoute, refetch: fetchRoadmaps,
    }}>
      {children}
    </GoalContext.Provider>
  )
}
