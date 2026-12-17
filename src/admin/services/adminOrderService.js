import adminApi from './adminApi'

const cleanQueryParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminOrders = async (params = {}) => {
  const { data } = await adminApi.get('/admin/orders', {
    params: cleanQueryParams(params),
  })
  return data
}

export const fetchAdminOrderById = async (id) => {
  const { data } = await adminApi.get(`/admin/orders/${id}`)
  return data
}

export const updateAdminOrderStatus = async (id, orderStatus) => {
  const { data } = await adminApi.put(`/admin/orders/${id}/status`, { orderStatus })
  return data
}

export const updateAdminPaymentStatus = async (id, payload) => {
  const { data } = await adminApi.put(`/admin/orders/${id}/payment-status`, payload)
  return data
}

export const updateAdminOrderShipping = async (id, payload) => {
  const { data } = await adminApi.put(`/admin/orders/${id}/shipping`, payload)
  return data
}

export const cancelAdminOrder = async (id, reason) => {
  const { data } = await adminApi.post(`/admin/orders/${id}/cancel`, { reason })
  return data
}
