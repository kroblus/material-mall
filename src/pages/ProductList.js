import React, { useMemo } from 'react';
import Grid from "@mui/material/Unstable_Grid2";
import { Box, Chip, Skeleton, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import ProductTile from "../components/ui/ProductTile";
import SectionHeader from '../components/ui/SectionHeader';
import EmptyState from '../components/ui/EmptyState';

const fallbackCategories = ['All', 'Health', 'Home', 'Pet', 'General'];

const ProductList = ({ products, loading = false }) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const { t } = useTranslation();

    const categories = useMemo(() => {
        const fromProducts = products
            .map((product) => product.category)
            .filter(Boolean);
        return ['All', ...Array.from(new Set(fromProducts.length ? fromProducts : fallbackCategories.slice(1)))];
    }, [products]);

    const categoryFromUrl = searchParams.get('category') || 'All';
    const category = categories.includes(categoryFromUrl) ? categoryFromUrl : 'All';

    const filteredProducts = category === 'All'
        ? products
        : products.filter(product => product.category === category);

    const hotProducts = [...products].sort((a, b) => Number(b.sales || 0) - Number(a.sales || 0)).slice(0, 3);

    const handleCategoryChange = (nextCategory) => {
        const nextParams = new URLSearchParams(searchParams);
        if (nextCategory === 'All') {
            nextParams.delete('category');
        } else {
            nextParams.set('category', nextCategory);
        }
        setSearchParams(nextParams, { replace: true });
    };

    if (loading) {
        return (
            <Grid container spacing={3}>
                {Array.from({ length: 8 }).map((_, index) => (
                    <Grid key={index} xs={12} sm={6} md={3}>
                        <Skeleton variant="rounded" height={360} sx={{ borderRadius: '8px' }} />
                    </Grid>
                ))}
            </Grid>
        );
    }

    return (
        <Box sx={{ width: '100%' }}>
            {hotProducts.length > 0 && (
                <Box sx={{ mb: { xs: 6, md: 9 } }}>
                    <SectionHeader
                        eyebrow={t('home.hot', 'Hot Products')}
                        title={t('home.hotTitle', 'The current edit')}
                        subtitle={t('home.hotSubtitle', 'A few pieces with the strongest signal right now.')}
                    />
                    <Grid container spacing={3} alignItems="flex-start">
                        {hotProducts.map((product, index) => (
                            <Grid key={product.id} xs={12} md={index === 0 ? 6 : 3}>
                                <ProductTile product={product} featured={index === 0} />
                            </Grid>
                        ))}
                    </Grid>
                </Box>
            )}

            <SectionHeader
                eyebrow={t('home.categories', 'Categories')}
                title={t('home.allProductsTitle', 'Browse the collection')}
                subtitle={t('home.allProductsSubtitle', 'Filter by mood, use, or category — every card leads to a clearer product story.')}
                action={
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        {categories.map((cat) => (
                            <Chip
                                key={cat}
                                label={t(`category.${cat.toLowerCase()}`, cat)}
                                onClick={() => handleCategoryChange(cat)}
                                color={category === cat ? 'primary' : 'default'}
                                variant={category === cat ? 'filled' : 'outlined'}
                                sx={{ borderRadius: 999 }}
                            />
                        ))}
                    </Stack>
                }
            />

            {filteredProducts.length > 0 ? (
                <Grid container spacing={3} alignItems="flex-start">
                    {filteredProducts.map((product) => (
                        <Grid key={product.id} xs={12} sm={6} md={4} lg={3}>
                            <ProductTile product={product} />
                        </Grid>
                    ))}
                </Grid>
            ) : (
                <EmptyState
                    title={t('home.emptyTitle', 'No products found')}
                    subtitle={t('home.emptySubtitle', 'Try another keyword or switch categories.')}
                    actionLabel={t('home.showAll', 'Show all')}
                    onAction={() => handleCategoryChange('All')}
                />
            )}
        </Box>
    );
};

export default ProductList;
