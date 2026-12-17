import adminApi from './adminApi'

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminReturns = async (params = {}) => {
  const { data } = await adminApi.get('/admin/returns', {
    params: cleanParams(params),
  })
  return data
}

export const fetchAdminReturnById = async (id) => {
  const { data } = await adminApi.get(`/admin/returns/${id}`)
  return data
}

export const updateAdminReturnStatus = async (id, payload) => {
  const { data } = await adminApi.put(`/admin/returns/${id}/status`, payload)
  return data
}

export const inspectAdminReturn = async (id, payload) => {
  const { data } = await adminApi.put(`/admin/returns/${id}/inspection`, payload)
  return data
}

export const recordAdminReturnRefund = async (id, payload) => {
  const { data } = await adminApi.post(`/admin/returns/${id}/refund`, payload)
  return data
}
