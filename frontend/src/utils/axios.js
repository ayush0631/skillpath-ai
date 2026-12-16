import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const sessionCheck = error.config?.url === '/auth/me'
      const passwordError = error.config?.url === '/users/password' &&
        error.response.data?.message === 'Invalid current password'
      const publicPaths = ['/', '/about', '/login', '/register']
      const onPublicPage = publicPaths.includes(window.location.pathname)

      if (!sessionCheck && !passwordError && !onPublicPage) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api
