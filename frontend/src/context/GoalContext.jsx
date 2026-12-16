import { createContext, useContext } from 'react'

export const GoalContext = createContext()

export const useGoal = () => {
  const context = useContext(GoalContext)
  if (!context) throw new Error('useGoal must be used within GoalProvider')
  return context
}
