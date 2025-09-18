import {
    Card,
    CardActionArea,
    CardContent,
    CardMedia,
    Typography,
    Box,
    Chip
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import useImgUrl from "../hooks/useImgUrl";
import PropTypes from "prop-types";
import { useTranslation } from 'react-i18next';
import { alpha, useTheme } from '@mui/material/styles';

const ProductCard = ({ product }) => {
    const navigate = useNavigate();
    const image = useImgUrl(product.id);
    const { t } = useTranslation();
    const theme = useTheme();

    return (
        <Card
            sx={{
                position: 'relative',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.3s ease',
                '&:hover': {
                    transform: 'translateY(-10px)',
                    boxShadow: '0 16px 30px rgba(0, 0, 0, 0.1)',
                },
            }}
        >
            {product.sales > 50 && (
                <Chip
                    label={t('product.hotSelling', '热卖')}
                    color="error"
                    size="small"
                    sx={{
                        position: 'absolute',
                        top: 10,
                        right: 10,
                        zIndex: 1,
                        fontWeight: 'bold',
                    }}
                />
            )}
            
            <CardActionArea 
                onClick={() => navigate(`/product/${product.id}`)}
                sx={{ 
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    height: '100%' 
                }}
            >
                <CardMedia
                    component="img"
                    height="180"
                    src={image}
                    alt={product.name}
                    sx={{ 
                        objectFit: 'cover',
                        borderBottom: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`
                    }}
                />
                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Typography 
                        gutterBottom 
                        variant="body1" 
                        component="div" 
                        sx={{ 
                            fontWeight: 500,
                            mb: 1,
                            height: '40px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical'
                        }}
                    >
                        {product.name}
                    </Typography>
                    
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
                        <Typography 
                            variant="h6" 
                            color="primary.main"
                            fontWeight="bold"
                            sx={{ 
                                fontSize: '1.25rem',
                            }}
                        >
                            {t('product.price', { price: product.price })}
                        </Typography>
                        
                        <Typography 
                            variant="caption" 
                            color="text.secondary"
                            sx={{ fontSize: '0.8rem' }}
                        >
                            {t('product.sales', '销量')}: {product.sales}
                        </Typography>
                    </Box>
                </CardContent>
            </CardActionArea>
        </Card>
    );
}

ProductCard.propTypes = {
    product: PropTypes.object.isRequired
}

export default ProductCard;