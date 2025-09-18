import {createBrowserRouter} from "react-router-dom";
import App from "../App";
import Product from "../page/Product";
import Login from "../page/Login";
import SignUp from "../page/SignUp";
import Cart from "../page/cart/Cart";
import ProductInfo from "../views/Product/ProductInfo";
import Role from "../views/Role/Role";
import ProductAdd from "../views/Product/ProductAdd";
import MyLayout from "../views/Layout/MyLayout";
import Order from "../page/Order";
import Supplier from "../page/Supplier";
import OrderList from "../views/Order/OrderList";
import Checkout from "../page/Check/Checkout";
import ProductCheck from "../views/Role/ProductCheck";
import UserProfile from "../page/UserProfile";
import Dashboard from "../component/Dashboard";
import SalesPredictionChart from "../views/Role/SalesPredictionChart";

const router = createBrowserRouter([
    {
        path: '/',
        element: <App/>
    },
    {
        path: '/userProfile',
        element: <UserProfile/>
    },
    {
        path: '/dashboard',
        element: <Dashboard/>
    },
    {
        path: '/product/:id',
        element: <Product/>
    },
    {
        path: '/login',
        element: <Login/>
    },
    {
        path: '/signUp',
        element: <SignUp/>
    },
    {
        path: '/cart',
        element: <Cart/>,
    },
    {
        path: '/order',
        element: <Order/>,
    },
    {
        path: '/supplier/:supplierId',
        element: <Supplier/>
    },
    {
        path: '/checkout',
        element: <Checkout/>
    },
    {
        path: '/layout',
        element:<MyLayout/>,
        children: [
            {
                element: <ProductInfo/>,
                index: true
            },
            {
                path: 'role',
                element: <Role/>
            },
            {
                path: 'productAdd',
                element: <ProductAdd/>
            },
            {
                path: 'orderList',
                element: <OrderList/>
            },
            {
                path: 'productCheck',
                element: <ProductCheck/>
            },
            {
                path: 'sales-prediction',
                element: <SalesPredictionChart/>
            }
        ]
    }
])

export default router;