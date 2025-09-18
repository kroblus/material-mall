import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
    Box, 
    Typography, 
    Button, 
    Checkbox, 
    List, 
    ListItem, 
    Container, 
    Paper, 
    Divider,
    Badge,
    IconButton 
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import CartItem from './CartItem';
import { removeItemFromCart } from '../../redux/reducers/cartSlice';
import { addItemToCart } from "../../redux/reducers/cartSlice";
import Nav from "../Nav";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const Cart = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const cartItems = useSelector(state => state.cart.items);
    const [selectedItems, setSelectedItems] = React.useState(new Set());
    const { t } = useTranslation();
    const theme = useTheme();

    useEffect(() => {
        console.log(cartItems);
    }, [cartItems]);

    const handleAdd = (item) => {
        dispatch(addItemToCart(item));
    };

    const handleRemove = (itemId) => {
        dispatch(removeItemFromCart(itemId));
    };

    const handleSelectItem = (itemId) => {
        setSelectedItems((prevSelectedItems) =>
            prevSelectedItems.has(itemId)
                ? new Set([...prevSelectedItems].filter((id) => id !== itemId))
                : new Set(prevSelectedItems).add(itemId)
        );
    };

    const handleSelectAll = () => {
        if (selectedItems.size === cartItems.length) {
            setSelectedItems(new Set());
        } else {
            setSelectedItems(new Set(cartItems.map((item) => item.id)));
        }
    };

    const handleClearSelected = () => {
        selectedItems.forEach(itemId => {
            dispatch(removeItemFromCart(itemId));
        });
        setSelectedItems(new Set());
    };

    const totalAmount = cartItems
        .filter((item) => selectedItems.has(item.id))
        .reduce((acc, item) => acc + item.price * item.quantity, 0);

    const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);

    return (
        <>
            <Nav />
            <Container maxWidth="lg">
                <Box 
                    sx={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        mb: 3, 
                        mt: 5,
                        justifyContent: 'space-between'
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <IconButton 
                            color="primary" 
                            onClick={() => navigate('/')}
                            sx={{ 
                                mr: 2,
                                backgroundColor: alpha(theme.palette.primary.light, 0.1),
                                '&:hover': {
                                    backgroundColor: alpha(theme.palette.primary.light, 0.2),
                                }
                            }}
                        >
                            <ArrowBackIcon />
                        </IconButton>
                        <Typography 
                            variant="h4" 
                            fontWeight="bold"
                            color="primary.dark"
                        >
                            {t('cart.title')}
                        </Typography>
                    </Box>
                    <Badge 
                        badgeContent={totalItems} 
                        color="primary"
                        sx={{ 
                            '& .MuiBadge-badge': { 
                                fontSize: '0.8rem',
                                height: '22px',
                                minWidth: '22px'
                            } 
                        }}
                    >
                        <ShoppingCartIcon color="primary" sx={{ fontSize: 28 }} />
                    </Badge>
                </Box>

                <Paper 
                    elevation={0} 
                    sx={{ 
                        p: 3, 
                        mb: 5, 
                        borderRadius: theme.shape.borderRadius * 1.5,
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)'
                    }}
                >
                    <Box 
                        sx={{ 
                            mb: 2, 
                            p: 2, 
                            display: 'flex', 
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: alpha(theme.palette.primary.light, 0.05),
                            borderRadius: theme.shape.borderRadius
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Checkbox
                                checked={selectedItems.size === cartItems.length && cartItems.length > 0}
                                onChange={handleSelectAll}
                                color="primary"
                                sx={{ 
                                    '&.Mui-checked': {
                                        color: theme.palette.primary.main,
                                    }
                                }}
                            />
                            <Typography fontWeight={500}>{t('cart.selectAll')}</Typography>
                        </Box>
                        {selectedItems.size > 0 && (
                            <Button 
                                startIcon={<DeleteOutlineIcon />}
                                onClick={handleClearSelected}
                                color="error"
                                variant="outlined"
                                size="small"
                                sx={{ 
                                    borderRadius: theme.shape.borderRadius * 1.5,
                                    textTransform: 'none'
                                }}
                            >
                                {t('cart.removeSelected')}
                            </Button>
                        )}
                    </Box>
                    
                    <Divider sx={{ mb: 2 }} />
                    
                    {cartItems.length > 0 ? (
                        <List sx={{ width: '100%' }}>
                            {cartItems.map((item) => (
                                <React.Fragment key={item.id}>
                                    <ListItem 
                                        sx={{ 
                                            display: 'flex', 
                                            alignItems: 'center',
                                            p: 2,
                                            backgroundColor: selectedItems.has(item.id) 
                                                ? alpha(theme.palette.primary.light, 0.05)
                                                : 'transparent',
                                            borderRadius: theme.shape.borderRadius,
                                            mb: 1
                                        }}
                                    >
                                        <Checkbox
                                            checked={selectedItems.has(item.id)}
                                            onChange={() => handleSelectItem(item.id)}
                                            sx={{ 
                                                mr: 1,
                                                '&.Mui-checked': {
                                                    color: theme.palette.primary.main,
                                                }
                                            }}
                                        />
                                        <CartItem item={item} onAdd={handleAdd} onRemove={handleRemove} />
                                    </ListItem>
                                    <Divider sx={{ my: 1 }} />
                                </React.Fragment>
                            ))}
                        </List>
                    ) : (
                        <Box 
                            sx={{ 
                                py: 5, 
                                textAlign: 'center',
                                color: 'text.secondary'
                            }}
                        >
                            <ShoppingCartIcon sx={{ fontSize: 60, mb: 2, color: alpha(theme.palette.primary.main, 0.3) }} />
                            <Typography variant="h6">
                                {t('cart.empty')}
                            </Typography>
                            <Button 
                                variant="contained" 
                                color="primary" 
                                onClick={() => navigate('/')}
                                sx={{ 
                                    mt: 2,
                                    borderRadius: theme.shape.borderRadius * 1.5,
                                    textTransform: 'none',
                                    px: 3
                                }}
                            >
                                {t('cart.goShopping')}
                            </Button>
                        </Box>
                    )}
                    
                    {cartItems.length > 0 && (
                        <Box 
                            mt={3} 
                            p={2}
                            display="flex" 
                            justifyContent="space-between" 
                            alignItems="center"
                            sx={{ 
                                borderRadius: theme.shape.borderRadius,
                                backgroundColor: alpha(theme.palette.primary.light, 0.05),
                            }}
                        >
                            <Typography variant="h6" fontWeight="bold">
                                {t('cart.total', {total: totalAmount.toFixed(2)})}
                            </Typography>
                            <Button 
                                variant="contained" 
                                color="primary" 
                                onClick={() => navigate(`/checkout`)}
                                sx={{ 
                                    borderRadius: theme.shape.borderRadius * 1.5,
                                    textTransform: 'none',
                                    px: 4,
                                    py: 1
                                }}
                            >
                                {t('cart.buy')}
                            </Button>
                        </Box>
                    )}
                </Paper>
            </Container>
        </>
    );
};

export default Cart;
