import * as React from 'react';
import { styled, alpha, useTheme } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import SearchBasic from "../components/SearchBasic";
import { IconButton, Badge, Avatar, Container, Button, Collapse, Stack, Typography } from "@mui/material";
import ShoppingCartIcon from '@mui/icons-material/ShoppingCartOutlined';
import DescriptionIcon from '@mui/icons-material/DescriptionOutlined';
import PersonIcon from '@mui/icons-material/PersonOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import SearchIcon from '@mui/icons-material/Search';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from 'react-i18next';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { fetchCart } from '../api/cart';
import { setCartItems } from '../redux/reducers/cartSlice';
import { fetchNotifications } from '../api/notifications';

const NavAction = styled(IconButton)(({ theme }) => ({
    marginLeft: 6,
    width: 42,
    height: 42,
    backgroundColor: alpha(theme.palette.background.paper, 0.62),
    border: `1px solid ${alpha(theme.palette.text.primary, 0.10)}`,
    color: theme.palette.text.primary,
    transition: 'transform 220ms ease, background-color 220ms ease',
    '&:hover': {
        backgroundColor: theme.palette.background.paper,
        transform: 'translateY(-2px)',
    },
}));

const Nav = ({ setProducts, products = [] }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { t, i18n } = useTranslation();
    const { role, user, sessionChecked } = useSelector(state => state.user);
    const cartItems = useSelector(state => state.cart.items);
    const theme = useTheme();
    const [showMobileSearch, setShowMobileSearch] = React.useState(false);
    const [unreadNotifications, setUnreadNotifications] = React.useState(0);
    const [pendingAccountNavigation, setPendingAccountNavigation] = React.useState(false);
    const totalItems = cartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const canSearch = typeof setProducts === 'function';
    const accountPath = React.useMemo(() => (
        !role ? '/login' : role === 'user' ? '/dashboard' : '/layout'
    ), [role]);

    React.useEffect(() => {
        if (!user?.userId) return;
        fetchCart(user.userId)
            .then((cart) => dispatch(setCartItems(cart.items || [])))
            .catch(console.error);
    }, [dispatch, user?.userId]);

    React.useEffect(() => {
        if (!user?.userId) {
            setUnreadNotifications(0);
            return;
        }
        fetchNotifications()
            .then((notifications) => setUnreadNotifications(
                notifications.filter((notification) => !notification.readAt).length
            ))
            .catch(() => setUnreadNotifications(0));
    }, [user?.userId]);

    React.useEffect(() => {
        if (!pendingAccountNavigation || !sessionChecked) return;
        setPendingAccountNavigation(false);
        navigate(accountPath);
    }, [accountPath, navigate, pendingAccountNavigation, sessionChecked]);

    const goAccount = () => {
        if (!sessionChecked) {
            setPendingAccountNavigation(true);
            return;
        }
        navigate(accountPath);
    };

    return (
        <>
            <AppBar
                position="sticky"
                elevation={0}
                sx={{
                    top: 0,
                    backgroundColor: alpha(theme.palette.background.default, 0.82),
                    backdropFilter: 'blur(22px)',
                    borderBottom: `1px solid ${alpha(theme.palette.text.primary, 0.10)}`,
                    color: theme.palette.text.primary,
                    zIndex: theme.zIndex.appBar,
                }}
            >
                <Container maxWidth="lg">
                    <Toolbar disableGutters sx={{ minHeight: 74 }}>
                        <Button
                            component={RouterLink}
                            to="/"
                            startIcon={<StorefrontRoundedIcon />}
                            sx={{
                                px: 0,
                                mr: { xs: 1, md: 4 },
                                color: 'text.primary',
                                '&:hover': { backgroundColor: 'transparent', boxShadow: 'none' },
                            }}
                        >
                            <Box sx={{ textAlign: 'left' }}>
                                <Typography variant="h6" sx={{ lineHeight: 1, fontFamily: '"Georgia", serif' }}>
                                    Online Stone
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                                    Editorial Commerce
                                </Typography>
                            </Box>
                        </Button>

                        <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', lg: 'flex' }, mr: 3 }}>
                            <Button component={RouterLink} to="/" sx={{ whiteSpace: 'nowrap', minWidth: 'max-content' }}>
                                {t('home.title')}
                            </Button>
                            <Button component={RouterLink} to="/order" sx={{ whiteSpace: 'nowrap', minWidth: 'max-content' }}>
                                {t('order.title')}
                            </Button>
                        </Stack>

                        <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>
                            {canSearch && <SearchBasic setProducts={setProducts} products={products} />}
                        </Box>

                        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center' }}>
                            {canSearch && (
                                <NavAction
                                    onClick={() => setShowMobileSearch((value) => !value)}
                                    aria-label="search"
                                    sx={{ display: { xs: 'inline-flex', md: 'none' } }}
                                >
                                    <SearchIcon />
                                </NavAction>
                            )}

                            <NavAction component={RouterLink} to="/cart" aria-label={t('cart.title', 'Cart')}>
                                <Badge badgeContent={totalItems} color="secondary">
                                    <ShoppingCartIcon />
                                </Badge>
                            </NavAction>

                            <NavAction component={RouterLink} to="/order" aria-label={t('order.title', 'Orders')}>
                                <DescriptionIcon />
                            </NavAction>

                            {role ? (
                                <NavAction component={RouterLink} to="/notifications" aria-label={t('notifications.title', 'Notifications')}>
                                    <Badge badgeContent={unreadNotifications} color="secondary">
                                        <NotificationsOutlinedIcon />
                                    </Badge>
                                </NavAction>
                            ) : null}

                            <NavAction onClick={goAccount} aria-label={t('dashboard.title', 'Account dashboard')}>
                                <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.main' }}>
                                    <PersonIcon fontSize="small" />
                                </Avatar>
                            </NavAction>

                            <Select
                                value={i18n.language}
                                onChange={(e) => i18n.changeLanguage(e.target.value)}
                                displayEmpty
                                size="small"
                                sx={{
                                    ml: 1,
                                    minWidth: { xs: 72, sm: 106 },
                                    borderRadius: 999,
                                    bgcolor: alpha(theme.palette.background.paper, 0.62),
                                    '& .MuiOutlinedInput-notchedOutline': {
                                        borderColor: alpha(theme.palette.text.primary, 0.10),
                                    },
                                }}
                            >
                                <MenuItem value="en">English</MenuItem>
                                <MenuItem value="zh">中文</MenuItem>
                                <MenuItem value="ru">Русский</MenuItem>
                            </Select>
                        </Box>
                    </Toolbar>

                    {canSearch && (
                        <Collapse in={showMobileSearch} timeout="auto" unmountOnExit>
                            <Box sx={{ display: { xs: 'block', md: 'none' }, pb: 2 }}>
                                <SearchBasic setProducts={setProducts} products={products} />
                            </Box>
                        </Collapse>
                    )}
                </Container>
            </AppBar>
        </>
    );
};

export default Nav;
