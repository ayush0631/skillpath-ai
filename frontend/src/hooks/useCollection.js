import { useEffect, useState } from 'react'
import api from '../utils/axios'

export default function useCollection(url, field) {
  const [items, setItems] = useState([])
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()
    api.get(url, { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return
      if (!Array.isArray(data[field])) throw new Error('Invalid list')
      setItems(data[field])
      setStatus('ready')
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error')
    })
    return () => controller.abort()
  }, [url, field, attempt])

  const load = () => {
    setStatus('loading')
    setAttempt(n => n + 1)
  }

  return { items, setItems, load, isLoading: status === 'loading', failed: status === 'error' }
}
