
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/products';
let productsRequest = null;

// GET ALL PRODUCTS
export const getAllProducts = async () => {
  if (!productsRequest) {
    productsRequest = axios
      .get(API_URL)
      .then((response) => response.data)
      .finally(() => {
        productsRequest = null;
      });
  }

  return productsRequest;
};

export const getProductById = async (id) => {
  const response = await axios.get(`${API_URL}/${id}`);
  return response.data;
};

export const getRelatedProducts = async (id) => {
  const response = await axios.get(`${API_URL}/related/${id}`);
  return response.data;
};
