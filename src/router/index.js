import {createBrowserRouter} from "react-router-dom";
import App from "../App";
import Product from "../pages/Product";
import Login from "../pages/Login";
import SignUp from "../pages/SignUp";
import Cart from "../pages/cart/Cart";
import ProductManagement from "../admin/products/ProductManagement";
import UserManagement from "../admin/users/UserManagement";
import ProductCreate from "../admin/products/ProductCreate";
import AdminLayout from "../admin/layout/AdminLayout";
import Order from "../pages/Order";
import OrderManagement from "../admin/orders/OrderManagement";
import Checkout from "../pages/checkout/Checkout";
import ProductReview from "../admin/roles/ProductReview";
import UserProfile from "../pages/UserProfile";
import Dashboard from "../components/Dashboard";
import SalesPredictionChart from "../admin/roles/SalesPredictionChart";
import CategoryManagement from "../admin/categories/CategoryManagement";
import RequireRole from "../components/routing/RequireRole";
import MerchantManagement from "../admin/merchants/MerchantManagement";
import MerchantProfile from "../admin/merchants/MerchantProfile";
import ManagementDashboard from "../admin/dashboard/ManagementDashboard";
import BlockAdminRoute from "../components/routing/BlockAdminRoute";
import MerchantStore from "../pages/MerchantStore";
import CommentManagement from "../admin/reviews/CommentManagement";

const router = createBrowserRouter([
    {
        path: '/',
        element: <BlockAdminRoute><App/></BlockAdminRoute>
    },
    {
        path: '/userProfile',
        element: <BlockAdminRoute><UserProfile/></BlockAdminRoute>
    },
    {
        path: '/dashboard',
        element: <RequireRole allowedRoles={['user']}><Dashboard/></RequireRole>
    },
    {
        path: '/product/:id',
        element: <BlockAdminRoute><Product/></BlockAdminRoute>
    },
    {
        path: '/merchant/:merchantId',
        element: <BlockAdminRoute><MerchantStore/></BlockAdminRoute>
    },
    {
        path: '/login',
        element: <BlockAdminRoute><Login/></BlockAdminRoute>
    },
    {
        path: '/signUp',
        element: <BlockAdminRoute><SignUp/></BlockAdminRoute>
    },
    {
        path: '/cart',
        element: <BlockAdminRoute><Cart/></BlockAdminRoute>,
    },
    {
        path: '/order',
        element: <BlockAdminRoute><Order/></BlockAdminRoute>,
    },
    {
        path: '/checkout',
        element: <BlockAdminRoute><Checkout/></BlockAdminRoute>
    },
    {
        path: '/layout',
        element: <RequireRole allowedRoles={['admin', 'merchant']}><AdminLayout/></RequireRole>,
        children: [
            {
                element: <ManagementDashboard/>,
                index: true
            },
            {
                path: 'products',
                element: <ProductManagement/>
            },
            {
                path: 'role',
                element: <RequireRole allowedRoles={['admin']}><UserManagement/></RequireRole>
            },
            {
                path: 'users',
                element: <RequireRole allowedRoles={['admin']}><UserManagement/></RequireRole>
            },
            {
                path: 'merchants',
                element: <RequireRole allowedRoles={['admin']}><MerchantManagement/></RequireRole>
            },
            {
                path: 'shop',
                element: <RequireRole allowedRoles={['merchant']}><MerchantProfile/></RequireRole>
            },
            {
                path: 'categories',
                element: <RequireRole allowedRoles={['admin']}><CategoryManagement/></RequireRole>
            },
            {
                path: 'productAdd',
                element: <RequireRole allowedRoles={['merchant']}><ProductCreate/></RequireRole>
            },
            {
                path: 'orderList',
                element: <OrderManagement/>
            },
            {
                path: 'productCheck',
                element: <RequireRole allowedRoles={['admin']}><ProductReview/></RequireRole>
            },
            {
                path: 'comments',
                element: <RequireRole allowedRoles={['admin']}><CommentManagement/></RequireRole>
            },
            {
                path: 'sales-prediction',
                element: <SalesPredictionChart/>
            }
        ]
    }
])

export default router;
