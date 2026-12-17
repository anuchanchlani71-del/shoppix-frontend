import adminApi from './adminApi'

export const fetchAdminSettings = async () => {
  const { data } = await adminApi.get('/admin/settings')
  return data
}

export const updateAdminSettings = async (payload) => {
  const { data } = await adminApi.put('/admin/settings', payload)
  return data
}
