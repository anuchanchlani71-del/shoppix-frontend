import adminApi from './adminApi'

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminActivityLogs = async (params = {}) => {
  const { data } = await adminApi.get('/admin/activity-logs', { params: cleanParams(params) })
  return data
}

export const fetchAdminActivityLogById = async (id) => {
  const { data } = await adminApi.get(`/admin/activity-logs/${id}`)
  return data
}
