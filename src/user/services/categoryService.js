import axios from 'axios';

const API_URL = 'http://localhost:5000/api/categories';
let categoriesRequest = null;

export const getAllCategories = async () => {
  if (!categoriesRequest) {
    categoriesRequest = axios
      .get(API_URL)
      .then((response) => response.data)
      .finally(() => {
        categoriesRequest = null;
      });
  }

  return categoriesRequest;
};

export const getCategoryById = async (id) => {
  const response = await axios.get(`${API_URL}/${id}`);
  return response.data;
};

export const createCategory = async (categoryData) => {
  const response = await axios.post(API_URL, categoryData);
  return response.data;
};

export const updateCategory = async (id, categoryData) => {
  const response = await axios.put(`${API_URL}/${id}`, categoryData);
  return response.data;
};

export const deleteCategory = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`);
  return response.data;
};

export const getProductsByCategory = async (id, params = {}) => {
  const response = await axios.get(`${API_URL}/${id}/products`, { params });
  return response.data;
};
