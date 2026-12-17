import adminApi from './adminApi'

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchPermissionCatalog = async () => {
  const { data } = await adminApi.get('/admin/roles/permissions')
  return data
}

export const fetchAdminRoles = async (params = {}) => {
  const { data } = await adminApi.get('/admin/roles', { params: cleanParams(params) })
  return data
}

export const fetchAdminRoleById = async (id) => {
  const { data } = await adminApi.get(`/admin/roles/${id}`)
  return data
}

export const createAdminRole = async (payload) => {
  const { data } = await adminApi.post('/admin/roles', payload)
  return data
}

export const updateAdminRole = async (id, payload) => {
  const { data } = await adminApi.put(`/admin/roles/${id}`, payload)
  return data
}

export const toggleAdminRoleStatus = async (id, isActive) => {
  const { data } = await adminApi.patch(`/admin/roles/${id}/status`, { isActive })
  return data
}

export const deleteAdminRole = async (id) => {
  const { data } = await adminApi.delete(`/admin/roles/${id}`)
  return data
}

export const fetchAdminStaffUsers = async (params = {}) => {
  const { data } = await adminApi.get('/admin/roles/users', { params: cleanParams(params) })
  return data
}

export const assignAdminUserRole = async (userId, payload) => {
  const { data } = await adminApi.patch(`/admin/roles/users/${userId}/assign`, payload)
  return data
}
