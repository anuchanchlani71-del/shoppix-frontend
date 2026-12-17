import adminApi from './adminApi'

const cleanQueryParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminCustomers = async (params = {}) => {
  const { data } = await adminApi.get('/admin/customers', {
    params: cleanQueryParams(params),
  })
  return data
}

export const fetchAdminCustomerById = async (id) => {
  const { data } = await adminApi.get(`/admin/customers/${id}`)
  return data
}

export const updateAdminCustomerStatus = async (id, isActive) => {
  const { data } = await adminApi.patch(`/admin/customers/${id}/status`, { isActive })
  return data
}
