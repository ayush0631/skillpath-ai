function storage(type) {
  const memory = new Map()
  let blocked = false
  const run = (action, fallback) => {
    if (!blocked) {
      try {
        return action(window[type])
      } catch {
        blocked = true
      }
    }
    return fallback()
  }
  return {
    getItem: key => run(store => store.getItem(key), () => memory.get(key) ?? null),
    setItem: (key, value) => run(store => store.setItem(key, value), () => memory.set(key, value)),
    removeItem: key => run(store => store.removeItem(key), () => memory.delete(key)),
  }
}

export const preferences = storage('localStorage')
export const conversations = storage('sessionStorage')
