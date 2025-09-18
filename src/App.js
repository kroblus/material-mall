import React, {useState} from 'react';
import { ThemeProvider, CssBaseline, Container, Box } from '@mui/material';
import Nav from "./page/Nav";
import Carousels from "./page/Carousels";
import ProductList from "./page/ProductList";
import getProductData from "./data/productData";
import Footer from "./component/Footer";
import theme from './theme';

function App() {
    const [products, setProducts] = useState(getProductData())
    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <Box sx={{ 
                background: 'linear-gradient(to bottom, #f5f7fa 0%, #ffffff 100%)',
                minHeight: '100vh'
            }}>
                <Nav setProducts={setProducts}/>
                <Container maxWidth="lg" sx={{ pt: 2, pb: 6 }}>
                    <Carousels/>
                    <ProductList products={products}/>
                    <Footer/>
                </Container>
            </Box>
        </ThemeProvider>
    )
}

export default App;
