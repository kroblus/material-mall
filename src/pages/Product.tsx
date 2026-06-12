import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Nav from './Nav';
import Footer from '../components/Footer';
import {
    Alert,
    Box,
    Button,
    Chip,
    Container,
    Divider,
    Grid,
    IconButton,
    Avatar,
    Paper,
    Rating,
    Snackbar,
    Skeleton,
    Stack,
    TextField,
    Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useDispatch, useSelector } from 'react-redux';
import { setCartItems } from '../redux/reducers/cartSlice';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import FavoriteIcon from '@mui/icons-material/Favorite';
import ShareIcon from '@mui/icons-material/Share';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import PageShell from '../components/ui/PageShell';
import { fetchProductById } from '../api/products';
import { addCartItem } from '../api/cart';
import ProductImage from '../components/ui/ProductImage';
import type { ApiId } from '../api/commerce';
import type { ProductView } from '../api/catalog';
import type { ProductReview, ReviewEligibility } from '../api/engagement';
import type { UserSession } from '../api/session';
import { formatCurrency } from '../shared/lib/formatCurrency';
import {
    createProductReview,
    fetchProductReviews,
    fetchReviewEligibility,
} from '../api/reviews';
import {
    addFavorite,
    fetchFavorites,
    recordHistory,
    removeFavorite,
} from '../api/userActivity';

interface ProductRootState {
    user: UserSession;
}

interface ApiError {
    response?: {
        data?: {
            message?: string;
        } | string;
    };
}

interface FeedbackState {
    severity: 'success' | 'error' | 'info' | 'warning';
    message: string;
}

interface InfoPanelProps {
    icon: ReactNode;
    label: ReactNode;
    value: ReactNode;
    tint: string;
}

interface ReviewSectionProps {
    averageRating: number;
    reviewCount: number;
    reviews: ProductReview[];
    reviewsLoading: boolean;
    reviewEligibility: ReviewEligibility;
    reviewRating: number;
    reviewText: string;
    submittingReview: boolean;
    onRatingChange: (value: number) => void;
    onTextChange: (value: string) => void;
    onSubmit: () => void;
    onLogin: () => void;
    role: UserSession['role'];
    t: TFunction;
}

const getErrorMessage = (error: unknown, fallback: string) => {
    const data = (error as ApiError).response?.data;
    if (typeof data === 'string') return data;
    return data?.message || fallback;
};

const isApproved = (value: unknown) => String(value || '').toLowerCase() === 'approved';

const isCheckoutEnabled = (item: ProductView | null) => item?.merchantCheckoutEnabled === true;

const isPublicProduct = (item: ProductView) => {
    const merchantStatus = item.shopStatus ?? item.merchantStatus;
    return isApproved(item.status ?? item.productStatus) && (!merchantStatus || isApproved(merchantStatus));
};

const Product = () => {
    const dispatch = useDispatch();
    const { role, user } = useSelector((state: ProductRootState) => state.user);
    const navigate = useNavigate();
    const { id } = useParams();
    const [product, setProduct] = useState<ProductView | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [adding, setAdding] = useState(false);
    const [favoriteLoading, setFavoriteLoading] = useState(false);
    const [isFavorite, setIsFavorite] = useState(false);
    const [reviews, setReviews] = useState<ProductReview[]>([]);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [reviewEligibility, setReviewEligibility] = useState<ReviewEligibility>({ eligible: false, reason: 'loginRequired' });
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewText, setReviewText] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);
    const { t, i18n } = useTranslation();
    const theme = useTheme();

    useEffect(() => {
        if (!id) {
            setLoading(false);
            setProduct(null);
            setError(t('product.loadFailed', 'Product could not be loaded.'));
            return;
        }
        setLoading(true);
        setError('');
        fetchProductById(id)
            .then((item) => {
                if (!isPublicProduct(item) && role !== 'admin' && role !== 'merchant') {
                    setProduct(null);
                    setError(t('product.notAvailable', 'This product is not available in the storefront yet.'));
                    return;
                }
                setProduct(item);
            })
            .catch((fetchError) => {
                console.error(fetchError);
                setError(getErrorMessage(fetchError, t('product.loadFailed', 'Product could not be loaded.')));
            })
            .finally(() => setLoading(false));
    }, [id, role, t]);

    useEffect(() => {
        if (!id) {
            setReviews([]);
            return;
        }
        setReviewsLoading(true);
        fetchProductReviews(id)
            .then((items) => setReviews(items || []))
            .catch((reviewError) => {
                console.error(reviewError);
                setReviews([]);
            })
            .finally(() => setReviewsLoading(false));
    }, [id]);

    useEffect(() => {
        if (role !== 'user' || !user?.userId || !product?.id) {
            setIsFavorite(false);
            setReviewEligibility({ eligible: false, reason: role ? 'customerOnly' : 'loginRequired' });
            return;
        }

        recordHistory(user.userId, product.id).catch(console.error);
        fetchFavorites(user.userId)
            .then((items) => setIsFavorite((items || []).some((item) => String(item.id) === String(product.id))))
            .catch(console.error);
        fetchReviewEligibility(product.id, user.userId)
            .then((eligibility) => setReviewEligibility(eligibility || { eligible: false, reason: 'notPurchased' }))
            .catch((eligibilityError) => {
                console.error(eligibilityError);
                setReviewEligibility({ eligible: false, reason: 'notPurchased' });
            });
    }, [product?.id, role, user?.userId]);

    const addProductToCart = async (productId: ApiId | undefined) => {
        if (!user?.userId) {
            navigate('/login');
            return;
        }
        if (!productId) return;
        setAdding(true);
        try {
            const cart = await addCartItem(user.userId, productId, 1);
            dispatch(setCartItems(cart.items || []));
            setFeedback({ severity: 'success', message: t('product.addedToCart', 'Added to cart') });
        } catch (cartError) {
            console.error(cartError);
            setFeedback({ severity: 'error', message: t('product.addFailed', 'Could not add this product. Please try again.') });
        } finally {
            setAdding(false);
        }
    };

    const toggleFavorite = async () => {
        if (!product?.id) return;
        if (!user?.userId) {
            navigate('/login');
            return;
        }
        if (role !== 'user') {
            setFeedback({ severity: 'info', message: t('product.favoriteCustomerOnly', 'Favorites are available for customer accounts.') });
            return;
        }
        setFavoriteLoading(true);
        try {
            if (isFavorite) {
                await removeFavorite(user.userId, product.id);
                setIsFavorite(false);
                setFeedback({ severity: 'success', message: t('product.favoriteRemoved', 'Removed from favorites') });
            } else {
                await addFavorite(user.userId, product.id);
                setIsFavorite(true);
                setFeedback({ severity: 'success', message: t('product.favoriteAdded', 'Saved to favorites') });
            }
        } catch (favoriteError) {
            console.error(favoriteError);
            setFeedback({ severity: 'error', message: t('product.favoriteFailed', 'Favorite action failed. Please try again.') });
        } finally {
            setFavoriteLoading(false);
        }
    };

    const submitReview = async () => {
        if (!product?.id || !user?.userId) {
            navigate('/login');
            return;
        }
        if (!reviewText.trim()) {
            setFeedback({ severity: 'warning', message: t('reviews.textRequired', 'Please write a review before submitting.') });
            return;
        }
        setSubmittingReview(true);
        try {
            await createProductReview(product.id, {
                rating: reviewRating,
                reviewText: reviewText.trim(),
            });
            const [nextReviews, eligibility] = await Promise.all([
                fetchProductReviews(product.id),
                fetchReviewEligibility(product.id, user.userId),
            ]);
            setReviews(nextReviews || []);
            setReviewEligibility(eligibility || { eligible: false, reason: 'alreadyReviewed' });
            setReviewText('');
            setReviewRating(5);
            setFeedback({ severity: 'success', message: t('reviews.submitted', 'Review submitted') });
        } catch (reviewError) {
            console.error(reviewError);
            setFeedback({
                severity: 'error',
                message: getErrorMessage(reviewError, t('reviews.submitFailed', 'Review could not be submitted.')),
            });
        } finally {
            setSubmittingReview(false);
        }
    };

    const hasStock = Number(product?.stock || 0) > 0;
    const merchantCheckoutEnabled = isCheckoutEnabled(product);
    const reviewCount = reviews.length;
    const averageRating = reviewCount > 0
        ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviewCount
        : 0;
    const productId = product?.id ?? id;

    return (
        <PageShell>
            <Nav setProducts={undefined} />
            <Container maxWidth="lg" disableGutters sx={{ py: { xs: 4, md: 7 } }}>
                <Button startIcon={<ArrowBackRoundedIcon />} onClick={() => navigate('/')} variant="text" sx={{ mb: 3 }}>
                    {t('product.backToStore', 'Back to store')}
                </Button>

                {error && <Alert severity="warning" sx={{ mb: 3, borderRadius: '8px' }}>{error}</Alert>}

                {loading ? (
                    <Grid container spacing={4}>
                        <Grid item xs={12} md={6}><Skeleton variant="rounded" height={620} sx={{ borderRadius: '8px' }} /></Grid>
                        <Grid item xs={12} md={6}><Skeleton variant="rounded" height={620} sx={{ borderRadius: '8px' }} /></Grid>
                    </Grid>
                ) : product && (
                    <Grid container spacing={4} alignItems="stretch">
                        <Grid item xs={12} md={6}>
                            <Paper
                                elevation={0}
                                sx={{
                                    position: 'sticky',
                                    top: 96,
                                    overflow: 'hidden',
                                    borderRadius: '8px',
                                    minHeight: { xs: 420, md: 650 },
                                    bgcolor: 'rgba(255,250,240,0.72)',
                                    boxShadow: '0 38px 90px rgba(33,28,23,0.14)',
                                }}
                            >
                                <ProductImage
                                    src={product.imageUrl}
                                    alt={product.name}
                                    label={product.name}
                                    category={product.category}
                                    loading="eager"
                                    sx={{ width: '100%', height: '100%', minHeight: { xs: 420, md: 650 } }}
                                />
                            </Paper>
                        </Grid>

                        <Grid item xs={12} md={6}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: { xs: 3, md: 5 },
                                    minHeight: { md: 650 },
                                    borderRadius: '8px',
                                    bgcolor: 'rgba(255,250,240,0.82)',
                                    border: '1px solid rgba(33,28,23,0.10)',
                                    boxShadow: '0 26px 68px rgba(33,28,23,0.10)',
                                }}
                            >
                                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
                                    <Chip label={product.category || t('category.general', 'General')} color="primary" />
                                    <Stack direction="row" spacing={1}>
                                        <IconButton
                                            aria-label={t('product.saveFavorite', 'Save favorite')}
                                            disabled={favoriteLoading}
                                            onClick={toggleFavorite}
                                            color={isFavorite ? 'secondary' : 'default'}
                                        >
                                            {isFavorite ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                                        </IconButton>
                                        <IconButton aria-label={t('product.share', 'Share product')}><ShareIcon /></IconButton>
                                        <IconButton aria-label={t('product.bookmark', 'Bookmark product')}><BookmarkBorderIcon /></IconButton>
                                    </Stack>
                                </Stack>

                                <Typography variant="h1" sx={{ fontSize: { xs: '3rem', md: '4.8rem' }, lineHeight: 0.9, mb: 2 }}>
                                    {product.name}
                                </Typography>

                                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
                                    <Rating value={averageRating} readOnly precision={0.5} />
                                    <Typography color="text.secondary">
                                        {reviewCount > 0 ? `(${reviewCount})` : t('reviews.noReviewsShort', 'No reviews yet')}
                                    </Typography>
                                </Stack>

                                <Typography variant="h3" color="primary.main" sx={{ mb: 3 }}>
                                    {formatCurrency(Number(product.price || 0), i18n.language)}
                                </Typography>

                                <Typography color="text.secondary" sx={{ lineHeight: 1.95, fontSize: '1.05rem', mb: 4 }}>
                                    {product.description || t('product.noDescription', 'A considered object selected for the collection.')}
                                </Typography>

                                <Grid container spacing={2} sx={{ mb: 4 }}>
                                    <Grid item xs={12} sm={6}>
                                        <InfoPanel
                                            icon={<Inventory2OutlinedIcon />}
                                            label={t('product.stock')}
                                            value={hasStock ? product.stock : t('product.stockNotAvailable')}
                                            tint={alpha(theme.palette.primary.main, 0.08)}
                                        />
                                    </Grid>
                                    <Grid item xs={12} sm={6}>
                                        <InfoPanel
                                            icon={<LocalShippingOutlinedIcon />}
                                            label={t('product.sales')}
                                            value={product.sales || 0}
                                            tint={alpha(theme.palette.secondary.main, 0.10)}
                                        />
                                    </Grid>
                                </Grid>

                                {product.merchantId && (
                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p: 2.5,
                                            mb: 4,
                                            borderRadius: '8px',
                                            bgcolor: alpha(theme.palette.primary.main, 0.07),
                                            border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                                        }}
                                    >
                                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                                            <Avatar sx={{ bgcolor: 'primary.main' }}>
                                                <StorefrontRoundedIcon />
                                            </Avatar>
                                            <Box sx={{ minWidth: 0 }}>
                                                <Typography variant="overline" color="primary.main" sx={{ fontWeight: 900, letterSpacing: 0 }}>
                                                    {t('merchant.storefront', 'Merchant store')}
                                                </Typography>
                                                <Typography variant="h6" sx={{ overflowWrap: 'anywhere' }}>
                                                    {product.shopName || t('merchant.unnamed', 'Unnamed shop')}
                                                </Typography>
                                            </Box>
                                            <Button
                                                variant="outlined"
                                                startIcon={<StorefrontRoundedIcon />}
                                                onClick={() => navigate(`/merchant/${product.merchantId}`)}
                                                sx={{ ml: { sm: 'auto' } }}
                                            >
                                                {t('merchant.enterStore', 'Enter store')}
                                            </Button>
                                        </Stack>
                                    </Paper>
                                )}

                                {!merchantCheckoutEnabled && (
                                    <Alert severity="info" sx={{ mb: 4, borderRadius: '8px' }}>
                                        {t(
                                            'product.checkoutUnavailable',
                                            'This product is visible, but checkout is paused until the merchant completes WeChat Pay onboarding.'
                                        )}
                                    </Alert>
                                )}

                                <Divider sx={{ mb: 4 }} />

                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                                    <Chip
                                        label={hasStock ? t('product.stockAvailable') : t('product.stockNotAvailable')}
                                        color={hasStock ? 'success' : 'error'}
                                    />
                                    <Button
                                        variant="contained"
                                        disabled={!hasStock || adding}
                                        startIcon={<ShoppingCartIcon />}
                                        sx={{ ml: { sm: 'auto' }, px: 4, py: 1.35 }}
                                        onClick={() => addProductToCart(productId)}
                                    >
                                        {adding ? t('product.adding', 'Adding...') : t('product.add')}
                                    </Button>
                                </Stack>
                            </Paper>
                        </Grid>

                        <Grid item xs={12}>
                            <ReviewSection
                                averageRating={averageRating}
                                reviewCount={reviewCount}
                                reviews={reviews}
                                reviewsLoading={reviewsLoading}
                                reviewEligibility={reviewEligibility}
                                reviewRating={reviewRating}
                                reviewText={reviewText}
                                submittingReview={submittingReview}
                                onRatingChange={setReviewRating}
                                onTextChange={setReviewText}
                                onSubmit={submitReview}
                                onLogin={() => navigate('/login')}
                                role={role}
                                t={t}
                            />
                        </Grid>
                    </Grid>
                )}
            </Container>
            <Snackbar
                open={Boolean(feedback)}
                autoHideDuration={3600}
                onClose={() => setFeedback(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                {feedback ? (
                    <Alert onClose={() => setFeedback(null)} severity={feedback.severity} sx={{ width: '100%', borderRadius: '8px' }}>
                        {feedback.message}
                    </Alert>
                ) : undefined}
            </Snackbar>
            <Footer />
        </PageShell>
    );
};

const InfoPanel = ({ icon, label, value, tint }: InfoPanelProps) => (
    <Box sx={{ p: 2.5, borderRadius: '8px', bgcolor: tint }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ color: 'primary.main' }}>{icon}</Box>
            <Box>
                <Typography variant="body2" color="text.secondary">{label}</Typography>
                <Typography variant="h6">{value}</Typography>
            </Box>
        </Stack>
    </Box>
);

const eligibilityMessageKey: Record<string, string> = {
    loginRequired: 'reviews.loginRequired',
    notPurchased: 'reviews.notPurchased',
    alreadyReviewed: 'reviews.alreadyReviewed',
    customerOnly: 'reviews.customerOnly',
};

const ReviewSection = ({
    averageRating,
    reviewCount,
    reviews,
    reviewsLoading,
    reviewEligibility,
    reviewRating,
    reviewText,
    submittingReview,
    onRatingChange,
    onTextChange,
    onSubmit,
    onLogin,
    role,
    t,
}: ReviewSectionProps) => {
    const eligibilityReason = reviewEligibility.reason || 'notPurchased';

    return (
    <Paper
        elevation={0}
        sx={{
            p: { xs: 3, md: 4 },
            borderRadius: '8px',
            bgcolor: 'rgba(255,250,240,0.82)',
            border: '1px solid rgba(33,28,23,0.10)',
            boxShadow: '0 24px 60px rgba(33,28,23,0.08)',
        }}
    >
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} justifyContent="space-between" sx={{ mb: 3 }}>
            <Box>
                <Typography variant="overline" color="primary.main" sx={{ fontWeight: 900, letterSpacing: 0 }}>
                    {t('reviews.eyebrow', 'Customer notes')}
                </Typography>
                <Typography variant="h4">{t('reviews.title', 'Reviews')}</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.8 }}>
                    {t('reviews.subtitle', 'Only customers who bought this product can leave a review.')}
                </Typography>
            </Box>
            <Stack direction="row" spacing={1.4} alignItems="center">
                <Rating value={averageRating} readOnly precision={0.5} />
                <Typography fontWeight={900}>{averageRating ? averageRating.toFixed(1) : '-'}</Typography>
                <Typography color="text.secondary">
                    {t('reviews.count', '{{count}} reviews', { count: reviewCount })}
                </Typography>
            </Stack>
        </Stack>

        {role === 'user' && reviewEligibility?.eligible ? (
            <Paper
                elevation={0}
                sx={{ p: 2.5, mb: 3, borderRadius: '8px', bgcolor: 'rgba(31,72,64,0.07)' }}
            >
                <Stack spacing={2}>
                    <Typography variant="h6">{t('reviews.writeTitle', 'Write a review')}</Typography>
                    <Rating value={reviewRating} onChange={(_, value) => onRatingChange(value || 5)} />
                    <TextField
                        multiline
                        minRows={3}
                        value={reviewText}
                        onChange={(event) => onTextChange(event.target.value)}
                        placeholder={t('reviews.placeholder', 'Share what stood out after using this product.')}
                        fullWidth
                    />
                    <Button variant="contained" onClick={onSubmit} disabled={submittingReview} sx={{ alignSelf: 'flex-start' }}>
                        {submittingReview ? t('reviews.submitting', 'Submitting...') : t('reviews.submit', 'Submit review')}
                    </Button>
                </Stack>
            </Paper>
        ) : (
            <Alert
                severity={reviewEligibility?.reason === 'alreadyReviewed' ? 'success' : 'info'}
                sx={{ mb: 3, borderRadius: '8px' }}
                action={reviewEligibility?.reason === 'loginRequired' ? (
                    <Button color="inherit" size="small" onClick={onLogin}>{t('login.signIn', 'Sign in')}</Button>
                ) : undefined}
            >
                {t(
                    eligibilityMessageKey[eligibilityReason] || 'reviews.notPurchased',
                    'Buy this product before leaving a review.'
                )}
            </Alert>
        )}

        {reviewsLoading ? (
            <Stack spacing={1.5}>
                <Skeleton variant="rounded" height={90} />
                <Skeleton variant="rounded" height={90} />
            </Stack>
        ) : reviews.length > 0 ? (
            <Stack spacing={1.5}>
                {reviews.map((review) => (
                    <Paper
                        key={review.reviewId ?? `${review.user ?? 'user'}-${review.reviewDate ?? 'date'}-${review.reviewText ?? ''}`}
                        elevation={0}
                        sx={{ p: 2, borderRadius: '8px', border: '1px solid rgba(33,28,23,0.10)' }}
                    >
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="space-between">
                            <Stack direction="row" spacing={1.2} alignItems="center">
                                <Avatar sx={{ bgcolor: 'secondary.main', width: 38, height: 38 }}>
                                    <PersonOutlineRoundedIcon fontSize="small" />
                                </Avatar>
                                <Box>
                                    <Typography fontWeight={900}>{review.userName || t('dashboard.customer', 'Customer')}</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {review.reviewDate ? new Date(review.reviewDate).toLocaleString() : ''}
                                    </Typography>
                                </Box>
                            </Stack>
                            <Rating value={Number(review.rating || 0)} readOnly size="small" />
                        </Stack>
                        <Typography sx={{ mt: 1.5, lineHeight: 1.75 }}>{review.reviewText}</Typography>
                    </Paper>
                ))}
            </Stack>
        ) : (
            <Typography color="text.secondary">{t('reviews.empty', 'No customer reviews yet.')}</Typography>
        )}
    </Paper>
    );
};

export default Product;
