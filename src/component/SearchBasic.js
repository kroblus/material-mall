import {TextField} from "@mui/material";
import getProductData from "../data/productData";
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

const SearchBasic = ({setProducts}) => {
    const { t } = useTranslation();
    const searchProducts = e => {
        const searchValue = e.target.value;
        const productData = getProductData()
            .filter(product => product.name.toLowerCase().includes(searchValue.toLowerCase()))
        setProducts(productData);
    }

    return (
        <TextField
            onChange={e => searchProducts(e)}
            fullWidth
            id="standard-basic"
            label={t('home.search')}
            variant="standard"
        />
    )
}

SearchBasic.propTypes = {
    setProducts: PropTypes.func.isRequired
}

export default SearchBasic