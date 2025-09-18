import getSuppliers from "./suppilerData";

const suppliers = getSuppliers()

const getSupplierById = (id) => {
    return suppliers.find((merchant) => merchant.id.toString() === id.toString());
};

export {getSupplierById};