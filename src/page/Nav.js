import * as React from 'react';
import { styled, alpha, useTheme } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Unstable_Grid2';
import SearchBasic from "../component/SearchBasic";
import { IconButton, Typography, Badge, Avatar, Container, Button } from "@mui/material";
import ShoppingCartIcon from '@mui/icons-material/ShoppingCartOutlined';
import DescriptionIcon from '@mui/icons-material/DescriptionOutlined';
import PersonIcon from '@mui/icons-material/PersonOutlined';
import HomeIcon from '@mui/icons-material/Home';
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from 'react-i18next';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';

const StyledSelect = styled(Select)(({ theme }) => ({
    margin: '0 10px',
    borderRadius: theme.shape.borderRadius,
    fontSize: '0.9rem',
    minWidth: 100,
    backgroundColor: alpha(theme.palette.background.paper, 0.8),
    '& .MuiOutlinedInput-notchedOutline': {
        borderColor: alpha(theme.palette.primary.main, 0.2),
    },
    '&:hover .MuiOutlinedInput-notchedOutline': {
        borderColor: theme.palette.primary.light,
    },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
        borderColor: theme.palette.primary.main,
    },
}));

const StyledIconButton = styled(IconButton)(({ theme }) => ({
    margin: '0 5px',
    backgroundColor: alpha(theme.palette.primary.light, 0.1),
    borderRadius: theme.shape.borderRadius * 2,
    color: theme.palette.primary.main,
    transition: 'all 0.3s ease',
    '&:hover': {
        backgroundColor: alpha(theme.palette.primary.light, 0.2),
        transform: 'scale(1.05)',
        color: theme.palette.primary.dark,
    },
}));

const Nav = ({ setProducts }) => {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const { role } = useSelector(state => state.user);
    const theme = useTheme();

    return (
        <>
            <AppBar 
                position="fixed" 
                elevation={0}
                sx={{ 
                    backgroundColor: alpha(theme.palette.background.paper, 0.85),
                    backdropFilter: 'blur(10px)',
                    borderBottom: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                    color: theme.palette.text.primary
                }}
            >
                <Container maxWidth="lg">
                    <Toolbar disableGutters>
                        <Button
                            startIcon={<HomeIcon />}
                            onClick={() => navigate('/')}
                            sx={{ 
                                mr: 2, 
                                display: { xs: 'none', md: 'flex' },
                                fontWeight: 600,
                                textTransform: 'none',
                                fontSize: '1.1rem',
                                color: theme.palette.primary.main,
                            }}
                        >
                            {t('home.title')}
                        </Button>
                        
                        <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' } }}>
                            <SearchBasic setProducts={setProducts} />
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <StyledIconButton 
                                onClick={() => navigate('/cart')} 
                                aria-label="shopping cart"
                            >
                                <Badge badgeContent={0} color="error">
                                    <ShoppingCartIcon />
                                </Badge>
                            </StyledIconButton>
                            
                            <StyledIconButton 
                                onClick={() => navigate('/order')} 
                                aria-label="orders"
                            >
                                <DescriptionIcon />
                            </StyledIconButton>
                            
                            <StyledIconButton
                                onClick={() => role !== '' ? role === 'user' ? navigate('/userProfile') : navigate('/layout') : navigate('/login')}
                                aria-label="account"
                            >
                                <Avatar 
                                    sx={{ 
                                        width: 30, 
                                        height: 30, 
                                        backgroundColor: theme.palette.primary.light 
                                    }}
                                >
                                    <PersonIcon />
                                </Avatar>
                            </StyledIconButton>
                            
                            <StyledSelect
                                value={i18n.language}
                                onChange={(e) => i18n.changeLanguage(e.target.value)}
                                displayEmpty
                                inputProps={{ 'aria-label': 'Without label' }}
                                size="small"
                            >
                                <MenuItem value="en">English</MenuItem>
                                <MenuItem value="zh">中文</MenuItem>
                                <MenuItem value="ru">Русский</MenuItem>
                            </StyledSelect>
                        </Box>
                    </Toolbar>
                </Container>
            </AppBar>
            <Toolbar /> {/* This Box element serves as a placeholder */}
        </>
    )
}

export default Nav;
