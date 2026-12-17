import adminApi from './adminApi'

export const fetchAdminSubcategories = async ({ includeInactive = true, categoryId } = {}) => {
  const params = {}
  if (includeInactive) params.includeInactive = 'true'
  if (categoryId) params.categoryId = categoryId
  const { data } = await adminApi.get('/subcategories', { params })
  return data
}

export const createAdminSubcategory = async (payload) => {
  const { data } = await adminApi.post('/subcategories', payload)
  return data
}

export const updateAdminSubcategory = async (id, payload) => {
  const { data } = await adminApi.put(`/subcategories/${id}`, payload)
  return data
}

export const deleteAdminSubcategory = async (id) => {
  const { data } = await adminApi.delete(`/subcategories/${id}`)
  return data
}
