import adminApi from './adminApi'

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminNotifications = async (params = {}) => {
  const { data } = await adminApi.get('/admin/notifications', { params: cleanParams(params) })
  return data
}

export const fetchAdminUnreadCount = async () => {
  const { data } = await adminApi.get('/admin/notifications/unread-count')
  return data
}

export const markAdminNotificationRead = async (id, isRead = true) => {
  const { data } = await adminApi.patch(`/admin/notifications/${id}/read`, { isRead })
  return data
}

export const markAllAdminNotificationsRead = async () => {
  const { data } = await adminApi.patch('/admin/notifications/read-all')
  return data
}

export const deleteAdminNotification = async (id) => {
  const { data } = await adminApi.delete(`/admin/notifications/${id}`)
  return data
}
