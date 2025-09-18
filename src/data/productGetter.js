import getProductData from "./productData";

const getProductById = id => {
    return getProductData().filter(product => product.id.toString() === id.toString())[0];
}

const getProductBySupplierId = supplierId => {
    return getProductData().filter(product => product.supplierId.toString() === supplierId.toString());
}

export {getProductById, getProductBySupplierId};