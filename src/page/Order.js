import React, { useState } from 'react';
import {
    Box,
    Typography,
    Card,
    CardContent,
    CardActions,
    Button,
    Avatar,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Grid,
    Chip,
    IconButton,
    Divider,
    Paper,
    styled
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import Nav from "./Nav";
import Footer from "../component/Footer";
import { useTranslation } from 'react-i18next';

// 自定义样式组件
const OrderCard = styled(Card)(({ theme }) => ({
    marginBottom: 20,
    borderRadius: 16,
    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
    overflow: 'visible',
    transition: 'transform 0.3s ease, box-shadow 0.3s ease',
    '&:hover': {
        transform: 'translateY(-5px)',
        boxShadow: '0 12px 20px rgba(0,0,0,0.1)',
    },
}));

const OrderHeader = styled(Box)(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    borderBottom: '1px solid #f0f0f0',
}));

const StatusChip = styled(Chip)(({ status }) => {
    const statusColors = {
        Pending: { bg: '#e3f2fd', color: '#1976d2' },
        Processing: { bg: '#fff8e1', color: '#ff9800' },
        Delivered: { bg: '#e8f5e9', color: '#4caf50' },
        Cancelled: { bg: '#ffebee', color: '#f44336' }
    };
    
    return {
        backgroundColor: statusColors[status]?.bg || '#e0e0e0',
        color: statusColors[status]?.color || '#616161',
        fontWeight: 600,
        borderRadius: 8,
    };
});

const DetailItem = styled(Box)(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    marginBottom: 12,
}));

// 模拟订单数据
const orders = [
    { id: '#f0ba538b', qty: 3, purchaseDate: '10 Nov 2022', billingAddress: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', amount: 350, status: 'Pending', 
      items: [
        { name: '时尚连帽卫衣', price: 89, qty: 1, image: 'https://source.unsplash.com/random/100x100?hoodie' },
        { name: '街头运动鞋', price: 129, qty: 1, image: 'https://source.unsplash.com/random/100x100?sneakers' },
        { name: '休闲牛仔裤', price: 132, qty: 1, image: 'https://source.unsplash.com/random/100x100?jeans' }
      ] 
    },
    { id: '#1f10985b', qty: 3, purchaseDate: '10 Nov 2022', billingAddress: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', amount: 500, status: 'Processing',
      items: [
        { name: '波点连衣裙', price: 168, qty: 1, image: 'https://source.unsplash.com/random/100x100?dress' },
        { name: '真皮手提包', price: 269, qty: 1, image: 'https://source.unsplash.com/random/100x100?handbag' },
        { name: '银色耳环', price: 63, qty: 1, image: 'https://source.unsplash.com/random/100x100?earrings' }
      ]
    },
    { id: '#6d54d506', qty: 3, purchaseDate: '22 Dec 2020', billingAddress: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', amount: 700, status: 'Delivered',
      items: [
        { name: '羊毛大衣', price: 345, qty: 1, image: 'https://source.unsplash.com/random/100x100?coat' },
        { name: '羊绒围巾', price: 179, qty: 1, image: 'https://source.unsplash.com/random/100x100?scarf' },
        { name: '皮革手套', price: 176, qty: 1, image: 'https://source.unsplash.com/random/100x100?gloves' }
      ]
    },
    { id: '#753deee0', qty: 3, purchaseDate: '14 Dec 2020', billingAddress: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', amount: 300, status: 'Cancelled',
      items: [
        { name: '针织毛衣', price: 120, qty: 1, image: 'https://source.unsplash.com/random/100x100?sweater' },
        { name: '休闲帆布鞋', price: 89, qty: 1, image: 'https://source.unsplash.com/random/100x100?shoes' },
        { name: '棒球帽', price: 91, qty: 1, image: 'https://source.unsplash.com/random/100x100?cap' }
      ]
    },
    { id: '#63d35462', qty: 3, purchaseDate: '20 Nov 2020', billingAddress: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', amount: 700, status: 'Delivered',
      items: [
        { name: '真丝衬衫', price: 259, qty: 1, image: 'https://source.unsplash.com/random/100x100?shirt' },
        { name: '高腰裤', price: 220, qty: 1, image: 'https://source.unsplash.com/random/100x100?pants' },
        { name: '流苏装饰鞋', price: 221, qty: 1, image: 'https://source.unsplash.com/random/100x100?shoes' }
      ]
    },
];

const Order = () => {
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const { t } = useTranslation();

    const handleViewOrderDetails = (order) => {
        setSelectedOrder(order);
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
    };

    const getStatusIcon = (status) => {
        switch(status) {
            case 'Pending': return '⏳';
            case 'Processing': return '🔄';
            case 'Delivered': return '✅';
            case 'Cancelled': return '❌';
            default: return '📦';
        }
    };

    return (
        <>
            <Nav />
            <Box 
                sx={{ 
                    padding: 3, 
                    width: '100%', 
                    maxWidth: '800px', 
                    margin: 'auto', 
                    marginTop: 4, 
                    marginBottom: 4,
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center'
                }}
            >
                <Typography 
                    variant="h4" 
                    gutterBottom 
                    sx={{ 
                        fontWeight: 700, 
                        marginBottom: 4, 
                        color: '#262626',
                        textAlign: 'center',
                        position: 'relative',
                        '&:after': {
                            content: '""',
                            position: 'absolute',
                            bottom: -10,
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: 40,
                            height: 4,
                            backgroundColor: '#262626',
                            borderRadius: 2
                        }
                    }}
                >
                    {t('order.title')}
                </Typography>

                {orders.map((order) => (
                    <OrderCard key={order.id}>
                        <OrderHeader>
                            <Avatar sx={{ bgcolor: '#f5f5f5', color: '#262626', marginRight: 2 }}>
                                {getStatusIcon(order.status)}
                            </Avatar>
                            <Box sx={{ flexGrow: 1 }}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#262626' }}>
                                    {t('order.order')} {order.id}
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <AccessTimeIcon sx={{ fontSize: 14, marginRight: 0.5, color: '#8e8e8e' }} />
                                    <Typography variant="caption" sx={{ color: '#8e8e8e' }}>
                                        {order.purchaseDate}
                                    </Typography>
                                </Box>
                            </Box>
                            <StatusChip 
                                label={order.status} 
                                status={order.status} 
                                size="small"
                            />
                            <IconButton size="small" sx={{ marginLeft: 1 }}>
                                <MoreVertIcon fontSize="small" />
                            </IconButton>
                        </OrderHeader>

                        <CardContent sx={{ padding: '16px 20px' }}>
                            <Grid container spacing={2}>
                                <Grid item xs={12}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', marginBottom: 1 }}>
                                        <LocationOnIcon sx={{ color: '#8e8e8e', marginRight: 1, fontSize: 20 }} />
                                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: 14 }}>
                                            {order.billingAddress}
                                        </Typography>
                                    </Box>
                                </Grid>
                                
                                <Grid item xs={6}>
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                        <LocalShippingIcon sx={{ color: '#8e8e8e', marginRight: 1, fontSize: 20 }} />
                                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: 14 }}>
                                            {t('order.product quantity')} {order.qty}
                                        </Typography>
                                    </Box>
                                </Grid>
                                
                                <Grid item xs={6}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                                        <Typography variant="body2" sx={{ fontSize: 16, fontWeight: 600, color: '#262626' }}>
                                            {t('order.price', { price: order.amount })}
                                        </Typography>
                                    </Box>
                                </Grid>
                            </Grid>
                        </CardContent>

                        <CardActions sx={{ padding: '8px 16px 16px', justifyContent: 'center' }}>
                            <Button 
                                variant="outlined" 
                                onClick={() => handleViewOrderDetails(order)}
                                sx={{
                                    borderRadius: 8,
                                    textTransform: 'none',
                                    paddingX: 3,
                                    borderColor: '#dbdbdb',
                                    color: '#262626',
                                    '&:hover': {
                                        backgroundColor: '#fafafa',
                                        borderColor: '#a8a8a8',
                                    }
                                }}
                            >
                                {t('order.order details.title')}
                            </Button>
                        </CardActions>
                    </OrderCard>
                ))}
            </Box>

            <Dialog
                open={dialogOpen}
                onClose={handleCloseDialog}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        padding: 1
                    }
                }}
            >
                {selectedOrder && (
                    <>
                        <DialogTitle sx={{ 
                            display: 'flex', 
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '16px 24px'
                        }}>
                            <Typography variant="h6" sx={{ fontWeight: 600, color: '#262626' }}>
                                {t('order.order details.title')} {selectedOrder.id}
                            </Typography>
                            <IconButton onClick={handleCloseDialog} size="small">
                                <CloseIcon />
                            </IconButton>
                        </DialogTitle>
                        <Divider />
                        <DialogContent sx={{ padding: 3 }}>
                            <Grid container spacing={3}>
                                <Grid item xs={12}>
                                    <Paper 
                                        elevation={0} 
                                        sx={{
                                            backgroundColor: '#fafafa',
                                            borderRadius: 2,
                                            padding: 2
                                        }}
                                    >
                                        <Typography variant="subtitle2" sx={{ marginBottom: 1, color: '#262626', fontWeight: 600 }}>
                                            {t('order.order details.status')}
                                        </Typography>
                                        <StatusChip 
                                            label={selectedOrder.status} 
                                            status={selectedOrder.status} 
                                        />
                                    </Paper>
                                </Grid>
                                
                                <Grid item xs={12} md={6}>
                                    <DetailItem>
                                        <Typography variant="subtitle2" sx={{ width: 100, color: '#8e8e8e' }}>
                                            {t('order.order details.id')}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 500, color: '#262626' }}>
                                            {selectedOrder.id}
                                        </Typography>
                                    </DetailItem>
                                    <DetailItem>
                                        <Typography variant="subtitle2" sx={{ width: 100, color: '#8e8e8e' }}>
                                            {t('order.order details.date')}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 500, color: '#262626' }}>
                                            {selectedOrder.purchaseDate}
                                        </Typography>
                                    </DetailItem>
                                    <DetailItem>
                                        <Typography variant="subtitle2" sx={{ width: 100, color: '#8e8e8e' }}>
                                            {t('order.product quantity')}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 500, color: '#262626' }}>
                                            {selectedOrder.qty} {t('order.order details.product quantity')}
                                        </Typography>
                                    </DetailItem>
                                </Grid>
                                
                                <Grid item xs={12} md={6}>
                                    <DetailItem>
                                        <Typography variant="subtitle2" sx={{ width: 100, color: '#8e8e8e' }}>
                                            {t('order.order details.amount')}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#262626' }}>
                                            ${selectedOrder.amount}
                                        </Typography>
                                    </DetailItem>
                                    <DetailItem>
                                        <Typography variant="subtitle2" sx={{ width: 100, color: '#8e8e8e' }}>
                                            {t('order.order details.address')}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 500, color: '#262626' }}>
                                            {selectedOrder.billingAddress}
                                        </Typography>
                                    </DetailItem>
                                </Grid>
                                
                                <Grid item xs={12}>
                                    <Divider sx={{ marginY: 2 }} />
                                    <Typography variant="subtitle1" sx={{ marginBottom: 2, fontWeight: 600, color: '#262626' }}>
                                        {t('order.order details.product')}
                                    </Typography>
                                    
                                    {selectedOrder.items.map((item, index) => (
                                        <Box 
                                            key={index}
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                marginBottom: 2,
                                                padding: 2,
                                                borderRadius: 2,
                                                backgroundColor: '#f9f9f9'
                                            }}
                                        >
                                            <Avatar 
                                                src={item.image} 
                                                variant="rounded"
                                                sx={{ 
                                                    width: 70, 
                                                    height: 70, 
                                                    marginRight: 2,
                                                    borderRadius: 2
                                                }}
                                            />
                                            <Box sx={{ flexGrow: 1 }}>
                                                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#262626' }}>
                                                    {item.name}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    {t('order.product quantity')} {item.qty}
                                                </Typography>
                                            </Box>
                                            <Box>
                                                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#262626' }}>
                                                    {t('order.order details.product price', {price: item.price})}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    ))}
                                </Grid>
                            </Grid>
                        </DialogContent>
                        <DialogActions sx={{ padding: '16px 24px', justifyContent: 'center' }}>
                            <Button 
                                onClick={handleCloseDialog}
                                sx={{
                                    borderRadius: 8,
                                    textTransform: 'none',
                                    paddingX: 4,
                                    paddingY: 1,
                                    backgroundColor: '#0095f6',
                                    color: 'white',
                                    '&:hover': {
                                        backgroundColor: '#1877f2',
                                    }
                                }}
                            >
                                关闭
                            </Button>
                        </DialogActions>
                    </>
                )}
            </Dialog>
            
            <Footer />
        </>
    );
}

export default Order;
