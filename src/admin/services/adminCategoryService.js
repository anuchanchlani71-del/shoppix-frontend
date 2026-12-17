import adminApi from './adminApi'

export const fetchAdminCategories = async ({ includeInactive = true } = {}) => {
  const { data } = await adminApi.get('/categories', {
    params: includeInactive ? { includeInactive: 'true' } : undefined,
  })
  return data
}

export const fetchAdminCategoryById = async (id) => {
  const { data } = await adminApi.get(`/categories/${id}`)
  return data
}

export const createAdminCategory = async (payload) => {
  const { data } = await adminApi.post('/categories', payload)
  return data
}

export const updateAdminCategory = async (id, payload) => {
  const { data } = await adminApi.put(`/categories/${id}`, payload)
  return data
}

export const deleteAdminCategory = async (id) => {
  const { data } = await adminApi.delete(`/categories/${id}`)
  return data
}
