import {useNavigate, useParams} from "react-router-dom";
import Nav from "./Nav";
import React from "react";
import Footer from "../component/Footer";
import {
    Typography, Grid, Paper, Button, Box, Rating, 
    Chip, Divider, Avatar, IconButton, Card, CardContent, 
    CardMedia, Container, Stack
} from "@mui/material";
import {getProductById} from "../data/productGetter";
import useImgUrl from "../hooks/useImgUrl";
import getSupplierById from "../data/suppilerData";
import {useDispatch} from "react-redux";
import {addItemToCart} from "../redux/reducers/cartSlice";
import { useTranslation } from 'react-i18next';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ShareIcon from '@mui/icons-material/Share';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import SendIcon from '@mui/icons-material/Send';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';

const Product = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const param = useParams();
    const id = param.id;
    const product = getProductById(id);
    const image = useImgUrl(id);
    const supplierId = product.supplierId;
    const supplierName = getSupplierById(supplierId).name;

    const addProductToCart = (productId) => {
        const product = getProductById(productId);
        dispatch(addItemToCart(product));
    };

    const { t } = useTranslation();
    
    // 判断是否有库存
    const hasStock = product.stock > 0;

    return (
        <div style={{ backgroundColor: '#fafafa', minHeight: '100vh' }}>
            <Nav />
            <Container maxWidth="md" sx={{ py: 4 }}>
                <Card sx={{ 
                    borderRadius: 3, 
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    overflow: 'hidden',
                    mb: 3
                }}>
                    <Box sx={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        p: 2, 
                        borderBottom: '1px solid #f0f0f0'
                    }}>
                        <Avatar src={`/supplier-${supplierId}.jpg`} sx={{ mr: 1 }} />
                        <Typography variant="subtitle1" fontWeight="600">
                            {supplierName}
                        </Typography>
                    </Box>
                    
                    <CardMedia
                        component="img"
                        image={image}
                        alt={product.name}
                        sx={{ 
                            width: '100%', 
                            height: 'auto',
                            maxHeight: '500px',
                            objectFit: 'cover' 
                        }}
                    />
                    
                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        p: 2,
                        borderBottom: '1px solid #f0f0f0'
                    }}>
                        <Box>
                            <IconButton size="large">
                                <FavoriteBorderIcon />
                            </IconButton>
                            <IconButton size="large">
                                <ShareIcon />
                            </IconButton>
                        </Box>
                        <Box>
                            <IconButton size="large">
                                <BookmarkBorderIcon />
                            </IconButton>
                        </Box>
                    </Box>
                    
                    <CardContent sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="h5" fontWeight="600" gutterBottom>
                                {product.name}
                            </Typography>
                            <Box>
                                {hasStock ? (
                                    <Chip 
                                        label={t('product.stockAvailable')} 
                                        color="success" 
                                        size="small" 
                                        sx={{ fontWeight: 500 }}
                                    />
                                ) : (
                                    <Chip 
                                        label={t('product.stockNotAvailable')} 
                                        color="error" 
                                        size="small" 
                                        sx={{ fontWeight: 500 }}
                                    />
                                )}
                            </Box>
                        </Box>
                        
                        <Typography variant="h6" fontWeight="500" color="primary" sx={{ mb: 2 }}>
                            {t('product.price', { price: product.price })}
                        </Typography>
                        
                        <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
                            <Box component="span" fontWeight="600" color="text.primary">
                                {t('product.description')}
                            </Box>
                            {' '}{product.description}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', my: 2 }}>
                            <Rating value={4} readOnly precision={0.5} />
                            <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                                (50)
                            </Typography>
                        </Box>
                        
                        <Divider sx={{ my: 2 }} />
                        
                        <Box sx={{ mt: 2 }}>
                            <Button 
                                variant="contained" 
                                fullWidth
                                disabled={!hasStock}
                                startIcon={<ShoppingCartIcon />}
                                sx={{ 
                                    borderRadius: '8px', 
                                    py: 1.5,
                                    background: 'linear-gradient(45deg, #405DE6, #5851DB, #833AB4, #C13584, #E1306C, #FD1D1D)',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    fontSize: '1rem'
                                }} 
                                onClick={() => addProductToCart(id)}
                            >
                                {t('product.add')}
                            </Button>
                        </Box>
                    </CardContent>
                </Card>
                
                <Card sx={{ 
                    borderRadius: 3, 
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    overflow: 'hidden'
                }}>
                    <CardContent sx={{ p: 3 }}>
                        <Typography variant="h6" fontWeight="600" gutterBottom>
                            规格参数
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        
                        <Grid container spacing={2}>
                            <Grid item xs={6}>
                                <Typography variant="body2" color="text.secondary">
                                    {t('product.sales')}
                                </Typography>
                                <Typography variant="body1">
                                    {product.sales} {t('product.sales')}
                                </Typography>
                            </Grid>
                            <Grid item xs={6}>
                                <Typography variant="body2" color="text.secondary">
                                    {t('product.stock')}
                                </Typography>
                                <Typography variant="body1">
                                    {product.stock} {t('product.stock')}
                                </Typography>
                            </Grid>
                        </Grid>
                    </CardContent>
                </Card>
            </Container>
            <Footer />
        </div>
    );
};

export default Product;
