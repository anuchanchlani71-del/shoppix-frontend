import axios from 'axios';

const API_URL = 'http://localhost:5000/api/cart';

const getAuthConfig = () => {
  const token = localStorage.getItem('token');
  return token
    ? { headers: { Authorization: `Bearer ${token}` } }
    : {};
};

export const getStoredUserId = () => {
  try {
    const token = localStorage.getItem('token');
    if (!token) return '';

    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      if (user?.id) return String(user.id);
      if (user?._id) return String(user._id);
    }

    const payloadPart = token.split('.')[1];
    if (payloadPart) {
      const payload = JSON.parse(atob(payloadPart));
      if (payload?.userId) return String(payload.userId);
    }
  } catch {
    return '';
  }

  return '';
};

export const getCart = async (userId) => {
  const response = await axios.get(`${API_URL}/${userId}`, getAuthConfig());
  return response.data;
};

export const addToCart = async (userId, productId, quantity = 1) => {
  const response = await axios.post(
    `${API_URL}/add`,
    {
      userId,
      productId,
      quantity,
    },
    getAuthConfig()
  );
  return response.data;
};

export const updateCartQuantity = async (userId, productId, quantity) => {
  const response = await axios.put(
    `${API_URL}/update`,
    {
      userId,
      productId,
      quantity,
    },
    getAuthConfig()
  );
  return response.data;
};

export const removeFromCart = async (userId, productId) => {
  const response = await axios.delete(
    `${API_URL}/remove/${userId}/${productId}`,
    getAuthConfig()
  );
  return response.data;
};

export const clearCart = async (userId) => {
  const response = await axios.delete(
    `${API_URL}/clear/${userId}`,
    getAuthConfig()
  );
  return response.data;
};
