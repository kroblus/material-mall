import { useCallback, useEffect, useState, type ComponentType, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Alert, Button, Container } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { ProductView } from './api/catalog';
import { getApiErrorMessage } from './api/errors';
import Nav from "./pages/Nav";
import Carousels from "./pages/Carousels";
import ProductList from "./pages/ProductList";
import Footer from "./components/Footer";
import { fetchProducts } from './api/products';
import PageShell from './components/ui/PageShell';
import EmptyState from './components/ui/EmptyState';

type SetProducts = Dispatch<SetStateAction<ProductView[]>>;

interface StorefrontNavProps {
    setProducts: SetProducts;
    products: ProductView[];
}

interface ProductListProps {
    products: ProductView[];
    loading?: boolean;
}

interface ProductCarouselProps {
    products: ProductView[];
    loading?: boolean;
}

interface EmptyStateProps {
    title: ReactNode;
    subtitle?: ReactNode;
    actionLabel?: ReactNode;
    onAction?: () => void | Promise<void>;
    action?: ReactNode;
    icon?: ReactNode;
}

const StorefrontNav = Nav as ComponentType<StorefrontNavProps>;
const StorefrontCarousels = Carousels as ComponentType<ProductCarouselProps>;
const StorefrontProductList = ProductList as ComponentType<ProductListProps>;
const StorefrontEmptyState = EmptyState as ComponentType<EmptyStateProps>;

function App() {
    const { t } = useTranslation();
    const [products, setProducts] = useState<ProductView[]>([]);
    const [allProducts, setAllProducts] = useState<ProductView[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadProducts = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const items = await fetchProducts({ status: 'Approved' });
            const safeItems = Array.isArray(items) ? items : [];
            setProducts(safeItems);
            setAllProducts(safeItems);
        } catch (fetchError) {
            setProducts([]);
            setAllProducts([]);
            setError(getApiErrorMessage(
                fetchError,
                t('home.loadFailed', 'Products could not be loaded. Please check the API service.'),
            ));
        } finally {
            setLoading(false);
        }
    }, [t]);

    useEffect(() => {
        void loadProducts();
    }, [loadProducts]);

    return (
        <PageShell>
            <StorefrontNav setProducts={setProducts} products={allProducts}/>
            <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 6 }, pb: 7 }}>
                {error && (
                    <Alert
                        severity="warning"
                        sx={{ mb: 3, borderRadius: 4 }}
                        action={<Button color="inherit" size="small" onClick={loadProducts}>{t('common.retry', 'Retry')}</Button>}
                    >
                        {error}
                    </Alert>
                )}
                {!loading && !error && allProducts.length === 0 ? (
                    <StorefrontEmptyState
                        title={t('home.emptyTitle', 'No products found')}
                        subtitle={t('home.emptySubtitle', 'Try another keyword or switch categories.')}
                        actionLabel={t('common.retry', 'Retry')}
                        onAction={loadProducts}
                    />
                ) : (
                    <>
                        <StorefrontCarousels products={allProducts} loading={loading}/>
                        <StorefrontProductList products={products} loading={loading}/>
                    </>
                )}
                <Footer/>
            </Container>
        </PageShell>
    );
}

export default App;
