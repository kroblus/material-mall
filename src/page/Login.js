import * as React from 'react';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Typography from '@mui/material/Typography';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import Footer from "../component/Footer";
import {useEffect, useState} from "react";
import Nav from "./Nav";
import {useNavigate} from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {setUser} from "../redux/reducers/userSlice";
import axios from "axios";
import InstagramIcon from '@mui/icons-material/Instagram';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { Container } from '@mui/material';

// 创建 Instagram 风格的主题
const instagramTheme = createTheme({
  palette: {
    primary: {
      main: '#405DE6', // Instagram 蓝色
    },
    secondary: {
      main: '#C13584', // Instagram 粉红色/紫色
    },
    background: {
      default: '#FAFAFA', // Instagram 浅灰色背景
    },
  },
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      'Segoe UI',
      'Roboto',
      'Helvetica',
      'Arial',
      'sans-serif',
    ].join(','),
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 600,
          padding: '10px 0',
        },
        containedPrimary: {
          background: 'linear-gradient(45deg, #405DE6, #5851DB, #833AB4, #C13584, #E1306C, #FD1D1D)',
          '&:hover': {
            background: 'linear-gradient(45deg, #405DE6, #5851DB, #833AB4, #C13584, #E1306C, #FD1D1D)',
            opacity: 0.9,
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            backgroundColor: alpha('#FFFFFF', 0.9),
            '&.Mui-focused': {
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#405DE6',
              },
            },
          },
        },
      },
    },
  },
});

const Login = () => {
    const { t } = useTranslation();
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [openSnackbar, setOpenSnackbar] = useState(false);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { role } = useSelector(state => state.user);
    console.log(role)

    const handleLogin = async (email, password) => {
        if (!email || !password) {
            setError(t('login.error.emptyFields'));
            setOpenSnackbar(true);
            return;
        }
        
        try {
            const response = await axios.post(`http://localhost:8080/mall/login?email=${email}&password=${password}`);
            console.log("response:",response)
            setMessage(t('login.success', { firstName: response.data.user.firstName, lastName: response.data.user.lastName, role: response.data.role }));
            setOpenSnackbar(true);
            dispatch(setUser(response.data));
            if (response.data.role === 'admin' || response.data.role  === 'merchant') {
                navigate('/layout');
            } else {
                navigate('/');
            }
        } catch (error) {
            setError(t('login.error.failed', { message: error.response?.data || t('login.error.checkCredentials') }));
            setOpenSnackbar(true);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const email = data.get('email');
        const password = data.get('password');
        handleLogin(email, password);
    };

    const handleRememberMeChange = (event) => {
        setRememberMe(event.target.checked);
    };

    const handleCloseSnackbar = () => {
        setOpenSnackbar(false);
    };

    return (
        <>
            <ThemeProvider theme={instagramTheme}>
                <CssBaseline />
                <Nav/>
                <Container maxWidth="sm" sx={{ minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center' }}>
                    <Paper 
                        elevation={3} 
                        sx={{
                            mt: 4,
                            mb: 4, 
                            p: 4, 
                            borderRadius: 2,
                            width: '100%',
                            backgroundColor: '#FFFFFF',
                        }}
                    >
                        <Box
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                            }}
                        >
                            <Avatar sx={{ m: 1, bgcolor: 'secondary.main', width: 56, height: 56 }}>
                                <InstagramIcon fontSize="large" />
                            </Avatar>
                            <Typography component="h1" variant="h4" sx={{ fontWeight: 600, mb: 3, mt: 1 }}>
                                {t('login.title')}
                            </Typography>
                            <Box component="form" noValidate onSubmit={handleSubmit} sx={{ mt: 1, width: '100%' }}>
                                <TextField
                                    margin="normal"
                                    required
                                    fullWidth
                                    id="email"
                                    label={t('login.emailAddress')}
                                    name="email"
                                    autoComplete="email"
                                    autoFocus
                                    sx={{ mb: 2 }}
                                />
                                <TextField
                                    margin="normal"
                                    required
                                    fullWidth
                                    name="password"
                                    label={t('login.password')}
                                    type="password"
                                    id="password"
                                    autoComplete="current-password"
                                    sx={{ mb: 2 }}
                                />
                                <FormControlLabel
                                    control={<Checkbox value="remember" color="primary" onChange={handleRememberMeChange} />}
                                    label={t('login.rememberMe')}
                                    sx={{ mb: 2 }}
                                />
                                <Button
                                    type="submit"
                                    fullWidth
                                    variant="contained"
                                    sx={{ 
                                        mt: 2, 
                                        mb: 3,
                                        py: 1.5,
                                        fontSize: '1rem'
                                    }}
                                >
                                    {t('login.signIn')}
                                </Button>
                                <Grid container justifyContent="center">
                                    <Grid item>
                                        <Link href="/signUp" variant="body1" sx={{ 
                                            color: '#00376B', 
                                            textDecoration: 'none',
                                            fontWeight: 500,
                                            '&:hover': {
                                                textDecoration: 'underline',
                                            }
                                        }}>
                                            {t('login.noAccount')}
                                        </Link>
                                    </Grid>
                                </Grid>
                                <Box sx={{ mt: 5, mb: 3, textAlign: 'center' }}>
                                    <Typography variant="body2" color="text.secondary">
                                        {t('login.termsNotice')}
                                    </Typography>
                                </Box>
                            </Box>
                        </Box>
                    </Paper>
                </Container>
                <Footer />

                <Snackbar 
                    open={openSnackbar} 
                    autoHideDuration={6000} 
                    onClose={handleCloseSnackbar}
                    anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                >
                    <Alert 
                        onClose={handleCloseSnackbar} 
                        severity={error ? "error" : "success"} 
                        sx={{ width: '100%' }}
                    >
                        {error || message}
                    </Alert>
                </Snackbar>
            </ThemeProvider>
        </>
    );
}

export default Login