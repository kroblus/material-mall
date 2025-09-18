import axios from 'axios';

export const fetchProductsApi = async () => {
    try {
        const response = await axios.get('localhost:8080/api/products');
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.message || 'Failed to fetch products');
    }
};
