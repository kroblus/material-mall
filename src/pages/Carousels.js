import React from 'react';
import { Box, Button, Grid, Paper, Skeleton, Stack, Typography } from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import ProductImage from '../components/ui/ProductImage';

const Carousels = ({ products = [], loading = false }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const featured = products.slice(0, 3);
    const heroProduct = featured[0];

    if (loading) {
        return <Skeleton variant="rounded" height={520} sx={{ borderRadius: '8px', mb: 7 }} />;
    }

    return (
        <Paper
            elevation={0}
            sx={{
                position: 'relative',
                overflow: 'hidden',
                mb: { xs: 6, md: 9 },
                p: { xs: 3, md: 5 },
                borderRadius: '8px',
                bgcolor: '#211c17',
                color: 'background.paper',
                minHeight: { md: 540 },
                boxShadow: '0 38px 90px rgba(33,28,23,0.24)',
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    inset: 0,
                    opacity: 0.3,
                    backgroundImage:
                        'radial-gradient(circle at 18% 15%, rgba(199,134,101,0.55), transparent 26%), radial-gradient(circle at 86% 28%, rgba(77,117,107,0.55), transparent 28%)',
                },
            }}
        >
            <Grid container spacing={4} alignItems="center" sx={{ position: 'relative', zIndex: 1 }}>
                <Grid item xs={12} md={6}>
                    <Stack spacing={3}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ color: 'secondary.light' }}>
                            <AutoAwesomeRoundedIcon />
                            <Typography variant="overline" sx={{ fontWeight: 900, letterSpacing: '0.18em' }}>
                                {t('home.heroBadge', 'Curated picks')}
                            </Typography>
                        </Stack>
                        <Typography
                            variant="h1"
                            sx={{
                                maxWidth: 620,
                                fontSize: { xs: '3rem', sm: '4.5rem', md: '5.8rem' },
                                lineHeight: 0.88,
                            }}
                        >
                            {t('home.heroTitle', 'Objects with a point of view.')}
                        </Typography>
                        <Typography sx={{ maxWidth: 520, color: 'rgba(255,250,240,0.72)', fontSize: '1.06rem', lineHeight: 1.8 }}>
                            {t('home.heroSubtitle', 'A sharper storefront for useful, considered products — less noise, more texture.')}
                        </Typography>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                            <Button
                                variant="contained"
                                color="secondary"
                                endIcon={<ArrowForwardRoundedIcon />}
                                onClick={() => {
                                    if (heroProduct?.id) navigate(`/product/${heroProduct.id}`);
                                }}
                            >
                                {t('home.exploreFeature', 'Explore the edit')}
                            </Button>
                            <Button variant="outlined" sx={{ color: 'background.paper', borderColor: 'rgba(255,250,240,0.32)' }}>
                                {products.length} {t('home.productsCount', 'products')}
                            </Button>
                        </Stack>
                    </Stack>
                </Grid>

                <Grid item xs={12} md={6}>
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: '1.2fr 0.8fr',
                            gap: 2,
                            minHeight: { xs: 360, md: 460 },
                        }}
                    >
                        <HeroImage product={featured[0]} large />
                        <Stack spacing={2}>
                            <HeroImage product={featured[1]} />
                            <HeroImage product={featured[2]} />
                        </Stack>
                    </Box>
                </Grid>
            </Grid>
        </Paper>
    );
};

const HeroImage = ({ product, large = false }) => (
    <Box
        sx={{
            position: 'relative',
            minHeight: large ? '100%' : 0,
            borderRadius: '8px',
            overflow: 'hidden',
            bgcolor: 'rgba(255,250,240,0.10)',
            border: '1px solid rgba(255,250,240,0.14)',
        }}
    >
        <ProductImage
            src={product?.imageUrl}
            alt={product?.name}
            label={product?.name}
            category={product?.category}
            loading={large ? 'eager' : 'lazy'}
            sx={{ width: '100%', height: '100%', minHeight: large ? 460 : 220 }}
        />
        {product?.name && (
            <Box
                sx={{
                    position: 'absolute',
                    left: 14,
                    right: 14,
                    bottom: 14,
                    p: 1.5,
                    borderRadius: '8px',
                    bgcolor: 'rgba(33,28,23,0.62)',
                    backdropFilter: 'blur(16px)',
                }}
            >
                <Typography fontWeight={900} noWrap>{product.name}</Typography>
            </Box>
        )}
    </Box>
);

export default Carousels;
