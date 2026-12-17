import adminApi from './adminApi'

export const adminLoginRequest = async ({ email, password }) => {
  const { data } = await adminApi.post('/users/login', { email, password })
  return data
}

export const fetchAdminProfile = async () => {
  const { data } = await adminApi.get('/users/profile')
  return data
}

export const updateAdminProfile = async ({ name, email, phone }) => {
  const { data } = await adminApi.put('/users/profile', { name, email, phone })
  return data
}

export const checkBackendHealth = async () => {
  const start = performance.now()
  const { data } = await adminApi.get('/test')
  const latencyMs = Math.round(performance.now() - start)
  return { ...data, latencyMs }
}
