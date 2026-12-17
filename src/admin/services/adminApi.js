import axios from 'axios'

export const ADMIN_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

export const ADMIN_TOKEN_KEY = 'shoppix_admin_token'
export const ADMIN_USER_KEY = 'shoppix_admin_user'

export const getAdminToken = () => {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export const getStoredAdminUser = () => {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export const setAdminSession = (token, user) => {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token)
    if (user) localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user))
  } catch {
    // Ignore storage quota errors
  }
}

export const clearAdminSession = () => {
  try {
    localStorage.removeItem(ADMIN_TOKEN_KEY)
    localStorage.removeItem(ADMIN_USER_KEY)
  } catch {
    // Ignore storage errors
  }
}

const adminApi = axios.create({
  baseURL: ADMIN_API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

adminApi.interceptors.request.use((config) => {
  const token = getAdminToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const extractApiError = (error, fallback = 'Request failed. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback

export default adminApi
