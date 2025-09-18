import React, { useState } from 'react';
import ProductCard from "../component/ProductCard";
import Grid from "@mui/material/Unstable_Grid2";
import { Typography, Box, Chip, Paper, Divider, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import CategoryIcon from '@mui/icons-material/Category';

const ProductList = ({ products }) => {
    const [category, setCategory] = useState('All');
    const theme = useTheme();
    const { t } = useTranslation();

    const handleCategoryChange = (newCategory) => {
        setCategory(newCategory);
    };

    const categories = ['All', 'Health', 'Home', 'Pet', 'General'];
    // 翻译后的类别名称
    const translatedCategories = categories.map(cat => ({
        value: cat,
        label: t(`category.${cat.toLowerCase()}`, cat)
    }));

    const filteredProducts = category === 'All' ? products : products.filter(product => product.category === category);

    const hotProducts = [...products].sort((a, b) => b.sales - a.sales).slice(0, 5);

    return (
        <Box sx={{ width: '100%' }}>
            {/* 热门产品区域 */}
            <Paper 
                elevation={0} 
                sx={{ 
                    padding: '20px',
                    marginBottom: '30px',
                    borderRadius: theme.shape.borderRadius * 0.8,
                    backgroundColor: theme.palette.background.paper,
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)'
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <LocalFireDepartmentIcon 
                        color="error" 
                        sx={{ fontSize: 28, mr: 1 }} 
                    />
                    <Typography 
                        variant="h5" 
                        component="div" 
                        color="primary.dark"
                        fontWeight="bold"
                    >
                        {t('home.hot')}
                    </Typography>
                </Box>
                
                <Divider sx={{ mb: 3 }} />
                
                <Grid container spacing={3} sx={{ width: '100%', margin: 0 }}>
                    {hotProducts.map((product) => (
                        <Grid item key={product.id} xs={12} sm={6} md={4} lg={2.4} sx={{ padding: { xs: '8px', sm: '12px' } }}>
                            <ProductCard product={product} />
                        </Grid>
                    ))}
                </Grid>
            </Paper>

            {/* 分类和全部产品区域 */}
            <Paper 
                elevation={0} 
                sx={{ 
                    padding: '20px',
                    borderRadius: theme.shape.borderRadius * 0.8,
                    backgroundColor: theme.palette.background.paper,
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)'
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <CategoryIcon 
                        color="primary" 
                        sx={{ fontSize: 28, mr: 1 }} 
                    />
                    <Typography 
                        variant="h5" 
                        component="div" 
                        color="primary.dark"
                        fontWeight="bold"
                    >
                        {t('home.categories')}
                    </Typography>
                </Box>
                
                <Box sx={{ mb: 3 }}>
                    {translatedCategories.map((cat) => (
                        <Chip
                            key={cat.value}
                            label={cat.label}
                            onClick={() => handleCategoryChange(cat.value)}
                            color={category === cat.value ? 'primary' : 'default'}
                            variant={category === cat.value ? 'filled' : 'outlined'}
                            sx={{ 
                                mr: 1, 
                                mb: 1, 
                                px: 1, 
                                borderRadius: '16px',
                                fontSize: '0.95rem',
                                '&:hover': {
                                    backgroundColor: category === cat.value 
                                        ? theme.palette.primary.main 
                                        : theme.palette.action.hover
                                }
                            }}
                        />
                    ))}
                </Box>
                
                <Divider sx={{ mb: 3 }} />
                
                <Grid container spacing={3} sx={{ width: '100%', margin: 0 }}>
                    {filteredProducts.map((product) => (
                        <Grid item key={product.id} xs={12} sm={6} md={4} lg={3} sx={{ padding: { xs: '8px', sm: '12px' } }}>
                            <ProductCard product={product} />
                        </Grid>
                    ))}
                </Grid>
            </Paper>
        </Box>
    );
};

export default ProductList;
