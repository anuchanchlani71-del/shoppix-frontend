import adminApi from './adminApi'

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminOverviewAnalytics = async (params = {}) => {
  const { data } = await adminApi.get('/admin/analytics/overview', {
    params: cleanParams(params),
  })
  return data
}

export const fetchAdminSalesAnalytics = async (params = {}) => {
  const { data } = await adminApi.get('/admin/analytics/sales', {
    params: cleanParams(params),
  })
  return data
}

export const fetchAdminProductAnalytics = async (params = {}) => {
  const { data } = await adminApi.get('/admin/analytics/products', {
    params: cleanParams(params),
  })
  return data
}

export const fetchAdminCustomerAnalytics = async (params = {}) => {
  const { data } = await adminApi.get('/admin/analytics/customers', {
    params: cleanParams(params),
  })
  return data
}

export const fetchAdminOperationsAnalytics = async (params = {}) => {
  const { data } = await adminApi.get('/admin/analytics/operations', {
    params: cleanParams(params),
  })
  return data
}
