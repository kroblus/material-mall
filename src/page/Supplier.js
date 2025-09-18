import Nav from "./Nav";
import Footer from "../component/Footer";
import {useParams} from "react-router-dom";
import Grid from "@mui/material/Unstable_Grid2";
import ProductCard from "../component/ProductCard";
import {getProductBySupplierId} from "../data/productGetter";
import {getSupplierById} from "../data/supplierGetter";

const Supplier = () => {
    const param = useParams()
    const supplierId = param.supplierId;
    const supplier = getSupplierById(supplierId)
    const products = getProductBySupplierId(supplierId)

    return (
        <div align={'center'}>
            <Nav/>
            <h1>Merchant: {supplier.name}</h1>
            <p>{supplier.description}</p>
            <h2>phoneNumber: {supplier.phone}</h2>
            <h2>email: {supplier.email}</h2>
            <Grid style={{width: '80%', marginTop: '50px'}} container spacing={4} sx={{padding: '10px'}}>
                {products.map((product) => {
                    return (
                        <Grid item key={product.id} xs={3}>
                            <ProductCard key={product.id} product={product}/>
                        </Grid>
                    )
                })}
            </Grid>
            <Footer/>
        </div>
    )
}

export default Supplier;