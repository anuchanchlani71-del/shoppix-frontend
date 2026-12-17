import adminApi from './adminApi'

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminCoupons = async (params = {}) => {
  const { data } = await adminApi.get('/admin/coupons', {
    params: cleanParams(params),
  })
  return data
}

export const fetchAdminCouponById = async (id) => {
  const { data } = await adminApi.get(`/admin/coupons/${id}`)
  return data
}

export const createAdminCoupon = async (payload) => {
  const { data } = await adminApi.post('/admin/coupons', payload)
  return data
}

export const updateAdminCoupon = async (id, payload) => {
  const { data } = await adminApi.put(`/admin/coupons/${id}`, payload)
  return data
}

export const toggleAdminCouponStatus = async (id, isActive) => {
  const { data } = await adminApi.patch(`/admin/coupons/${id}/status`, { isActive })
  return data
}

export const deleteAdminCoupon = async (id) => {
  const { data } = await adminApi.delete(`/admin/coupons/${id}`)
  return data
}
