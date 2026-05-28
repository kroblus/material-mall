import { InputAdornment, TextField } from "@mui/material";
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

const SearchBasic = ({ setProducts, products, variant = 'outlined' }) => {
    const { t } = useTranslation();

    const searchProducts = (event) => {
        const searchValue = event.target.value.trim().toLowerCase();
        const productData = products.filter((product) =>
            [product.name, product.category, product.description]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(searchValue))
        );
        setProducts(searchValue ? productData : products);
    };

    return (
        <TextField
            onChange={searchProducts}
            fullWidth
            id="product-search"
            label={t('home.search')}
            variant={variant}
            size="small"
            InputProps={{
                startAdornment: (
                    <InputAdornment position="start">
                        <SearchRoundedIcon fontSize="small" />
                    </InputAdornment>
                ),
            }}
            sx={{
                maxWidth: 420,
                '& .MuiOutlinedInput-root': {
                    borderRadius: 999,
                    backgroundColor: 'rgba(255,250,240,0.76)',
                    backdropFilter: 'blur(12px)',
                },
            }}
        />
    );
};

SearchBasic.propTypes = {
    setProducts: PropTypes.func.isRequired,
    products: PropTypes.array.isRequired,
    variant: PropTypes.string,
};

export default SearchBasic;
