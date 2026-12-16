import { useCallback, useEffect, useState, useRef } from 'react'
import { conversations } from '../utils/storage'
import api from '../utils/axios'
import { useAuth } from '../context/AuthContext'

const createSessionId = () => {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

const greeting = [{ role: 'assistant', content: "Hi! I'm SkillPath AI 🤖 Ask me anything about your learning journey, concepts, or projects!" }]

const useChat = () => {
  const { user } = useAuth()
  const key = `skillpath:chat:${user._id}`
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const [sessionId, setSessionId] = useState('')
  const [sessions, setSessions] = useState([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const view = useRef(null)
  const sending = useRef(false)

  const restore = useCallback((choice) => {
    const version = Symbol()
    view.current = version
    return api.get('/chat/history').then(async ({ data }) => {
      if (view.current !== version) return
      const known = data.sessions.some(s => s.sessionId === choice)
      const pendingChoice = choice && conversations.getItem(`${key}:${choice}`)
      const id = choice === '' || known || pendingChoice ? choice : (data.sessions[0]?.sessionId ?? '')
      const list = pendingChoice && !known
        ? [{ sessionId: id, title: 'Pending conversation' }, ...data.sessions]
        : data.sessions
      setSessions(list)
      setSessionId(id)
      conversations.setItem(key, id)
      if (!id) {
        setMessages(greeting)
        return
      }

      const pendingKey = `${key}:${id}`
      while (view.current === version) {
        const pending = JSON.parse(conversations.getItem(pendingKey))
        let saved = []
        try {
          const { data } = await api.get(`/chat/history/${id}`)
          saved = data.session.messages
        } catch (err) {
          if (!pending || err.response?.status !== 404) throw err
        }
        if (view.current !== version) return
        if (pending && saved.length < pending.expected && (pending.failed || Date.now() >= pending.expires)) {
          setInput(pending.question.content)
          setMessages(saved.length ? saved : greeting)
          if (!saved.length) {
            setSessionId('')
            setSessions(prev => prev.filter(s => s.sessionId !== id))
            conversations.setItem(key, '')
          }
          conversations.removeItem(pendingKey)
          return
        }
        if (!pending || saved.length >= pending.expected) {
          conversations.removeItem(pendingKey)
          setMessages(saved)
          const title = saved.find(m => m.role === 'user')?.content.slice(0, 64)
          if (title) {
            setSessions(prev => prev.map(s => s.sessionId === id ? { ...s, title } : s))
          }
          return
        }
        const history = saved.length ? saved : greeting
        setMessages(history.at(-1)?.role === 'user' ? history : [...history, pending.question])
        setIsTyping(true)
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }).catch(() => {
      if (view.current === version) setError('Could not confirm the saved conversation. Reload chat to try again.')
    }).finally(() => {
      if (view.current === version) {
        setBusy(false)
        setIsTyping(false)
      }
    })
  }, [key])

  useEffect(() => {
    restore(conversations.getItem(key))
    return () => { view.current = null }
  }, [key, restore])

  const openChat = (choice = conversations.getItem(key)) => {
    if (choice !== null) conversations.setItem(key, choice)
    sending.current = false
    setBusy(true)
    setIsTyping(false)
    setError('')
    setMessages([])
    restore(choice)
  }

  const sendMessage = async (content) => {
    if (busy || error || sending.current) return
    sending.current = true
    const version = view.current
    const id = sessionId || createSessionId()
    const pendingKey = `${key}:${id}`
    const question = { role: 'user', content }
    conversations.setItem(key, id)
    const retrying = messages.at(-1)?.role === 'user' && messages.at(-1).content === content
    const pending = {
      question, expected: messages.length + (retrying ? 1 : 2), expires: Date.now() + 120000,
    }
    conversations.setItem(pendingKey, JSON.stringify(pending))
    setSessionId(id)
    setSessions(prev => {
      const title = prev.find(s => s.sessionId === id)?.title || content.slice(0, 64)
      return [{ sessionId: id, updatedAt: new Date(), title }, ...prev.filter(s => s.sessionId !== id)]
    })
    if (!retrying) setMessages(prev => [...prev, question])
    setIsTyping(true)
    setBusy(true)
    try {
      const target = sessionId ? { sessionId } : { newSessionId: id }
      const { data } = await api.post('/chat', { message: content, ...target })
      conversations.removeItem(pendingKey)
      if (view.current === version) setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])
    } catch {
      conversations.setItem(pendingKey, JSON.stringify({ ...pending, failed: true }))
      if (view.current === version) {
        setInput(content)
        setError('Could not confirm a reply. Reload chat to retry your question.')
      }
    } finally {
      if (view.current === version) {
        sending.current = false
        setIsTyping(false)
        setBusy(false)
      }
    }
  }

  return { input, setInput, messages, sessionId, sessions, busy, error, isTyping, sendMessage, openChat }
}

export default useChat
