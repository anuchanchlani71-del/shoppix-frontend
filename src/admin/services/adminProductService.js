import adminApi from './adminApi'

export const fetchAdminProducts = async (params = {}) => {
  const merged = { includeInactive: 'true', ...params }
  const cleanParams = Object.fromEntries(
    Object.entries(merged).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )
  const { data } = await adminApi.get('/products', { params: cleanParams })
  return data
}

export const fetchAdminProductById = async (id) => {
  const { data } = await adminApi.get(`/products/${id}`, {
    params: { includeInactive: 'true' },
  })
  return data
}

export const createAdminProduct = async (payload) => {
  const { data } = await adminApi.post('/products/add', payload)
  return data
}

export const updateAdminProduct = async (id, payload) => {
  const { data } = await adminApi.put(`/products/${id}`, payload)
  return data
}

export const deleteAdminProduct = async (id) => {
  const { data } = await adminApi.delete(`/products/${id}`)
  return data
}
