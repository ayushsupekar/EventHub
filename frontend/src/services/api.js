import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  withCredentials: true,
})

let accessToken = null

export function setAccessToken(token) {
  accessToken = token
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config
    if (error?.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true
      try {
        const refreshResponse = await api.post('/auth/refresh')
        setAccessToken(refreshResponse.data.access)
        originalRequest.headers.Authorization = `Bearer ${refreshResponse.data.access}`
        return api(originalRequest)
      } catch {
        setAccessToken(null)
      }
    }
    return Promise.reject(error)
  },
)

export default api
