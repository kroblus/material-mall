import React, {useEffect, useState} from 'react';
import { Alert, Button, Container } from '@mui/material';
import Nav from "./pages/Nav";
import Carousels from "./pages/Carousels";
import ProductList from "./pages/ProductList";
import Footer from "./components/Footer";
import { fetchProducts } from './api/products';
import PageShell from './components/ui/PageShell';
import EmptyState from './components/ui/EmptyState';

function App() {
    const [products, setProducts] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadProducts = () => {
        setLoading(true);
        setError('');
        fetchProducts({ status: 'Approved' })
            .then((items) => {
                const safeItems = Array.isArray(items) ? items : [];
                setProducts(safeItems);
                setAllProducts(safeItems);
            })
            .catch((fetchError) => {
                console.error(fetchError);
                setProducts([]);
                setAllProducts([]);
                setError('Products could not be loaded. Please check the API service.');
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadProducts();
    }, []);

    return (
        <PageShell>
            <Nav setProducts={setProducts} products={allProducts}/>
            <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 6 }, pb: 7 }}>
                {error && (
                    <Alert
                        severity="warning"
                        sx={{ mb: 3, borderRadius: 4 }}
                        action={<Button color="inherit" size="small" onClick={loadProducts}>Retry</Button>}
                    >
                        {error}
                    </Alert>
                )}
                {!loading && !error && allProducts.length === 0 ? (
                    <EmptyState
                        title="No products available"
                        subtitle="The storefront is ready, but there are no products from the API yet."
                        actionLabel="Retry"
                        onAction={loadProducts}
                    />
                ) : (
                    <>
                        <Carousels products={allProducts} loading={loading}/>
                        <ProductList products={products} loading={loading}/>
                    </>
                )}
                <Footer/>
            </Container>
        </PageShell>
    );
}

export default App;
