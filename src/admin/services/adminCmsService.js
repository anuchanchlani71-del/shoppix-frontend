import adminApi from './adminApi'

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminCmsItems = async (params = {}) => {
  const { data } = await adminApi.get('/admin/cms', { params: cleanParams(params) })
  return data
}

export const fetchAdminCmsById = async (id) => {
  const { data } = await adminApi.get(`/admin/cms/${id}`)
  return data
}

export const createAdminCmsItem = async (payload) => {
  const { data } = await adminApi.post('/admin/cms', payload)
  return data
}

export const updateAdminCmsItem = async (id, payload) => {
  const { data } = await adminApi.put(`/admin/cms/${id}`, payload)
  return data
}

export const toggleAdminCmsStatus = async (id, isPublished) => {
  const { data } = await adminApi.patch(`/admin/cms/${id}/status`, { isPublished })
  return data
}

export const deleteAdminCmsItem = async (id) => {
  const { data } = await adminApi.delete(`/admin/cms/${id}`)
  return data
}
