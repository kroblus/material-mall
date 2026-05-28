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
import Typography from '@mui/material/Typography';
import { ThemeProvider, alpha, useTheme } from '@mui/material/styles';
import Footer from "../components/Footer";
import {useState} from "react";
import Nav from "./Nav";
import {useNavigate} from "react-router-dom";
import { Link as RouterLink } from "react-router-dom";
import {useDispatch} from "react-redux";
import {setUser} from "../redux/reducers/userSlice";
import apiClient from "../api/client";
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { useTranslation } from 'react-i18next';
import { Container, Stack } from '@mui/material';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import theme from '../theme';
import PageShell from '../components/ui/PageShell';

const LoginContent = () => {
    const { t } = useTranslation();
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [openSnackbar, setOpenSnackbar] = useState(false);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const muiTheme = useTheme();

    const handleLogin = async (email, password) => {
        if (!email || !password) {
            setError(t('login.error.emptyFields'));
            setOpenSnackbar(true);
            return;
        }

        try {
            const response = await apiClient.post('/api/auth/login', { email, password });
            setMessage(t('login.success', {
                firstName: response.data.user.firstName,
                lastName: response.data.user.lastName,
                role: response.data.role
            }));
            setOpenSnackbar(true);
            dispatch(setUser({
                role: response.data.role,
                user: {
                    ...response.data.user,
                    merchantId: response.data.merchantId,
                    shopName: response.data.shopName,
                    shopStatus: response.data.shopStatus,
                    reviewNote: response.data.reviewNote,
                },
            }));
            navigate(response.data.role === 'admin' || response.data.role === 'merchant' ? '/layout' : '/');
        } catch (loginError) {
            setError(t('login.error.failed', {
                message: loginError.response?.data || t('login.error.checkCredentials')
            }));
            setOpenSnackbar(true);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        handleLogin(data.get('email'), data.get('password'));
    };

    return (
        <PageShell>
            <CssBaseline />
            <Nav />
            <Container maxWidth="lg" sx={{ minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', py: 5 }}>
                <Grid container spacing={4} alignItems="center">
                    <Grid item xs={12} md={6}>
                        <Box sx={{ maxWidth: 470 }}>
                            <Typography variant="overline" color="primary.main" sx={{ fontWeight: 700, letterSpacing: '0.14em' }}>
                                Online Stone
                            </Typography>
                            <Typography variant="h3" sx={{ mt: 1, mb: 2 }}>
                                {t('login.heroTitle', 'Welcome back')}
                            </Typography>
                            <Typography color="text.secondary" sx={{ fontSize: '1.05rem', lineHeight: 1.8 }}>
                                {t('login.heroSubtitle', 'Sign in to keep your cart, orders, and profile close at hand.')}
                            </Typography>
                        </Box>
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <Paper
                            elevation={0}
                            sx={{
                                p: { xs: 3, md: 4 },
                                borderRadius: '8px',
                                border: `1px solid ${alpha(muiTheme.palette.primary.main, 0.12)}`,
                                boxShadow: '0 22px 50px rgba(49, 70, 184, 0.12)',
                                backgroundColor: alpha(muiTheme.palette.background.paper, 0.88),
                                backdropFilter: 'blur(16px)',
                            }}
                        >
                            <Stack alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
                                <Avatar sx={{ bgcolor: 'primary.main', width: 58, height: 58 }}>
                                    <LockRoundedIcon />
                                </Avatar>
                                <Typography component="h1" variant="h4">
                                    {t('login.title')}
                                </Typography>
                            </Stack>

                            <Box component="form" noValidate onSubmit={handleSubmit}>
                                <TextField
                                    margin="normal"
                                    required
                                    fullWidth
                                    id="email"
                                    label={t('login.emailAddress')}
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    autoFocus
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
                                />
                                <FormControlLabel
                                    control={<Checkbox value="remember" color="primary" />}
                                    label={t('login.rememberMe')}
                                    sx={{ mt: 1 }}
                                />
                                <Button type="submit" fullWidth variant="contained" sx={{ mt: 2.5, mb: 2, py: 1.35 }}>
                                    {t('login.signIn')}
                                </Button>
                                <Box sx={{ textAlign: 'center' }}>
                                    <Link component={RouterLink} to="/signUp" variant="body1" underline="hover">
                                        {t('login.noAccount')}
                                    </Link>
                                </Box>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 4, textAlign: 'center' }}>
                                    {t('login.termsNotice')}
                                </Typography>
                            </Box>
                        </Paper>
                    </Grid>
                </Grid>
            </Container>
            <Footer />

            <Snackbar
                open={openSnackbar}
                autoHideDuration={6000}
                onClose={() => setOpenSnackbar(false)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert
                    onClose={() => setOpenSnackbar(false)}
                    severity={error ? "error" : "success"}
                    sx={{ width: '100%' }}
                >
                    {error || message}
                </Alert>
            </Snackbar>
        </PageShell>
    );
};

const Login = () => (
    <ThemeProvider theme={theme}>
        <LoginContent />
    </ThemeProvider>
);

export default Login;
