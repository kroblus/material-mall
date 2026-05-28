import {
    Box,
    Card,
    CardActionArea,
    CardContent,
    Chip,
    Stack,
    Typography,
} from '@mui/material';
import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import { alpha, useTheme } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ProductImage from './ProductImage';

const ProductTile = ({ product, featured = false }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const theme = useTheme();
    const image = product?.imageUrl;
    const hasStock = Number(product?.stock || 0) > 0;

    return (
        <Card
            elevation={0}
            sx={{
                height: '100%',
                borderRadius: '8px',
                overflow: 'hidden',
                border: '1px solid rgba(33,28,23,0.10)',
                bgcolor: 'rgba(255,252,245,0.82)',
                boxShadow: featured
                    ? '0 34px 80px rgba(33,28,23,0.16)'
                    : '0 18px 44px rgba(33,28,23,0.08)',
                transition: 'transform 260ms ease, box-shadow 260ms ease',
                '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: '0 32px 80px rgba(33,28,23,0.15)',
                },
            }}
        >
            <CardActionArea
                onClick={() => navigate(`/product/${product.id}`)}
                sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
            >
                <Box
                    sx={{
                        position: 'relative',
                        aspectRatio: featured ? '4 / 3' : '1 / 1',
                        overflow: 'hidden',
                        bgcolor: alpha(theme.palette.primary.main, 0.08),
                    }}
                >
                    <ProductImage
                        src={image}
                        alt={product.name}
                        label={product.name}
                        category={product.category}
                        sx={{ width: '100%', height: '100%' }}
                        imgSx={{
                            transform: 'scale(1.01)',
                            transition: 'transform 700ms ease',
                            '.MuiCard-root:hover &': {
                                transform: 'scale(1.08)',
                            },
                        }}
                    />
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                            position: 'absolute',
                            top: featured ? 28 : 22,
                            left: featured ? 28 : 22,
                            right: featured ? 28 : 22,
                        }}
                    >
                        {product.category && <Chip label={product.category} size="small" />}
                        {Number(product.sales || 0) > 50 && (
                            <Chip label={t('product.hotSelling', 'Hot')} size="small" color="secondary" />
                        )}
                    </Stack>
                    <Box
                        sx={{
                            position: 'absolute',
                            right: 14,
                            bottom: 14,
                            width: 42,
                            height: 42,
                            display: 'grid',
                            placeItems: 'center',
                            borderRadius: '50%',
                            bgcolor: 'rgba(255,252,245,0.86)',
                            color: 'text.primary',
                        }}
                    >
                        <ArrowOutwardRoundedIcon />
                    </Box>
                </Box>

                <CardContent
                    sx={{
                        p: featured ? 3 : 2.5,
                        pb: featured ? 3 : 2.5,
                        width: '100%',
                        flexGrow: 1,
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    <Typography
                        variant={featured ? 'h5' : 'h6'}
                        sx={{
                            mb: 1,
                            overflow: 'hidden',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                        }}
                    >
                        {product.name}
                    </Typography>
                    {featured && product.description && (
                        <Typography
                            color="text.secondary"
                            sx={{
                                mb: 2,
                                lineHeight: 1.7,
                                overflow: 'hidden',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                            }}
                        >
                            {product.description}
                        </Typography>
                    )}
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={2}
                        sx={{
                            mt: 'auto',
                            pt: featured && product.description ? 2 : 1.5,
                            flexWrap: 'nowrap',
                            minWidth: 0,
                        }}
                    >
                        <Typography
                            variant="h5"
                            color="primary.main"
                            noWrap
                            sx={{
                                minWidth: 0,
                                flex: '1 1 auto',
                                fontSize: featured ? { xs: '1.45rem', md: '1.75rem' } : 'clamp(1rem, 1.2vw, 1.32rem)',
                                lineHeight: 1.12,
                            }}
                        >
                            {t('product.price', { price: product.price })}
                        </Typography>
                        <Stack
                            direction="row"
                            spacing={0.75}
                            alignItems="center"
                            color={hasStock ? 'success.main' : 'error.main'}
                            sx={{ flex: '0 0 auto', whiteSpace: 'nowrap' }}
                        >
                            <Inventory2OutlinedIcon sx={{ fontSize: 17 }} />
                            <Typography variant="caption" fontWeight={800}>
                                {hasStock ? product.stock : t('product.stockNotAvailable')}
                            </Typography>
                        </Stack>
                    </Stack>
                </CardContent>
            </CardActionArea>
        </Card>
    );
};

export default ProductTile;
