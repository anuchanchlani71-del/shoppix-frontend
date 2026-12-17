import axios from 'axios';

const API_URL = 'http://localhost:5000/api/addresses';

const authHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const getAddresses = async () => {
  const response = await axios.get(API_URL, { headers: authHeaders() });
  return response.data;
};

export const createAddress = async (addressData) => {
  const response = await axios.post(API_URL, addressData, { headers: authHeaders() });
  return response.data;
};

export const updateAddress = async (id, addressData) => {
  const response = await axios.put(`${API_URL}/${id}`, addressData, { headers: authHeaders() });
  return response.data;
};

export const deleteAddress = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`, { headers: authHeaders() });
  return response.data;
};

export const setDefaultAddress = async (id) => {
  const response = await axios.patch(`${API_URL}/${id}/default`, {}, { headers: authHeaders() });
  return response.data;
};
