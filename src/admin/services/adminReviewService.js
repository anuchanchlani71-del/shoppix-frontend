import adminApi from './adminApi'

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  )

export const fetchAdminReviews = async (params = {}) => {
  const { data } = await adminApi.get('/admin/reviews', {
    params: cleanParams(params),
  })
  return data
}

export const fetchAdminReviewById = async (id) => {
  const { data } = await adminApi.get(`/admin/reviews/${id}`)
  return data
}

export const moderateAdminReview = async (id, payload) => {
  const { data } = await adminApi.put(`/admin/reviews/${id}/moderation`, payload)
  return data
}

export const respondToAdminReview = async (id, responseText) => {
  const { data } = await adminApi.post(`/admin/reviews/${id}/response`, {
    response: responseText,
  })
  return data
}

export const deleteAdminReview = async (id) => {
  const { data } = await adminApi.delete(`/admin/reviews/${id}`)
  return data
}
