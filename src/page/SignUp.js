import React from 'react';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Link from '@mui/material/Link';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import Footer from "../component/Footer";
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import axios from "axios";
import InstagramIcon from '@mui/icons-material/Instagram';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { alpha } from '@mui/material/styles';
import { MenuItem, Paper, Divider } from '@mui/material';
import Nav from "./Nav";
import { useTranslation } from 'react-i18next';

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

function SignUp() {
    const { t } = useTranslation();
    
    const validationSchema = Yup.object({
        firstName: Yup.string()
            .required(t('signup.validation.firstNameRequired')),
        lastName: Yup.string()
            .required(t('signup.validation.lastNameRequired')),
        phone: Yup.string()
            .length(11, t('signup.validation.phoneLength'))
            .required(t('signup.validation.phoneRequired')),
        email: Yup.string()
            .email(t('signup.validation.emailInvalid'))
            .required(t('signup.validation.emailRequired')),
        address: Yup.string()
            .required(t('signup.validation.addressRequired')),
        password: Yup.string()
            .min(8, t('signup.validation.passwordMin'))
            .required(t('signup.validation.passwordRequired')),
        confirmPassword: Yup.string()
            .oneOf([Yup.ref('password'), null], t('signup.validation.passwordMatch'))
            .required(t('signup.validation.confirmPasswordRequired')),
        role: Yup.string()
            .oneOf(['user', 'merchant'], t('signup.validation.roleInvalid'))
            .required(t('signup.validation.roleRequired')),
        shopName: Yup.string()
            .when('role', {
                is: 'merchant',
                then: Yup.string().required(t('signup.validation.shopNameRequired')),
            }),
        shopPhone: Yup.string()
            .when('role', {
                is: 'merchant',
                then: Yup.string().length(11, t('signup.validation.phoneLength')).required(t('signup.validation.shopPhoneRequired')),
            }),
        shopDescription: Yup.string()
            .when('role', {
                is: 'merchant',
                then: Yup.string().required(t('signup.validation.shopDescriptionRequired')),
            })
    });

    const [message, setMessage] = React.useState('');
    const [error, setError] = React.useState('');
    const [openSnackbar, setOpenSnackbar] = React.useState(false);

    const fetchUser = async (user, role, shopName, shopPhone, shopDescription ) => {
        try {
            const response = await axios.post('http://localhost:8080/mall/register', {
                    user,
                    role,
                    shopName,
                    shopPhone,
                    shopDescription
            });
            console.log(response);
            return response;
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const handleSubmit = async (event) => {
        console.log(event)
        const user = {
            firstName: event.firstName,
            lastName: event.lastName,
            phoneNumber: event.phone,
            email: event.email,
            address: event.address,
            password: event.password,
        }
        console.log("user: ", user)
        const role = event.role;
        const shopName = event.shopName;
        const shopPhone = event.shopPhone;
        const shopDescription = event.shopDescription;
        try {
            const response = await fetchUser(user, role, shopName, shopPhone, shopDescription );
            console.log(response);
            setMessage(t('signup.success'));
            setOpenSnackbar(true);
        } catch (error) {
            setError(t('signup.error', { message: error.response?.data || t('signup.checkInfo') }));
            setOpenSnackbar(true);
        }
    };

    const handleCloseSnackbar = () => {
        setOpenSnackbar(false);
    };

    return (
        <ThemeProvider theme={instagramTheme}>
            <CssBaseline />
            <Nav />
            <Container component="main" maxWidth="md">
                <Paper 
                    elevation={3} 
                    sx={{
                        mt: 8, 
                        mb: 4, 
                        p: 4, 
                        borderRadius: 2,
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
                        <Typography component="h1" variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
                            {t('signup.title')}
                        </Typography>
                        <Formik
                            initialValues={{
                                firstName: '',
                                lastName: '',
                                phone: '',
                                email: '',
                                address: '',
                                password: '',
                                confirmPassword: '',
                                role: 'user',
                                shopName: '',
                                shopPhone: '',
                                shopDescription: '',
                                allowExtraEmails: false,
                            }}
                            validationSchema={validationSchema}
                            onSubmit={handleSubmit}
                        >
                            {({ values, errors, touched, handleChange, handleBlur }) => (
                                <Form noValidate>
                                    <Grid container spacing={3}>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                autoComplete="given-name"
                                                name="firstName"
                                                required
                                                fullWidth
                                                id="firstName"
                                                label={t('signup.firstName')}
                                                autoFocus
                                                value={values.firstName}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.firstName && Boolean(errors.firstName)}
                                                helperText={touched.firstName && errors.firstName}
                                            />
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                required
                                                fullWidth
                                                id="lastName"
                                                label={t('signup.lastName')}
                                                name="lastName"
                                                autoComplete="family-name"
                                                value={values.lastName}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.lastName && Boolean(errors.lastName)}
                                                helperText={touched.lastName && errors.lastName}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                required
                                                fullWidth
                                                id="phone"
                                                label={t('signup.phone')}
                                                name="phone"
                                                autoComplete="tel"
                                                value={values.phone}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.phone && Boolean(errors.phone)}
                                                helperText={touched.phone && errors.phone}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                required
                                                fullWidth
                                                id="email"
                                                label={t('signup.email')}
                                                name="email"
                                                autoComplete="email"
                                                value={values.email}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.email && Boolean(errors.email)}
                                                helperText={touched.email && errors.email}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                required
                                                fullWidth
                                                id="address"
                                                label={t('signup.address')}
                                                name="address"
                                                autoComplete="address"
                                                value={values.address}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.address && Boolean(errors.address)}
                                                helperText={touched.address && errors.address}
                                            />
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                required
                                                fullWidth
                                                name="password"
                                                label={t('signup.password')}
                                                type="password"
                                                id="password"
                                                autoComplete="new-password"
                                                value={values.password}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.password && Boolean(errors.password)}
                                                helperText={touched.password && errors.password}
                                            />
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                required
                                                fullWidth
                                                name="confirmPassword"
                                                label={t('signup.confirmPassword')}
                                                type="password"
                                                id="confirmPassword"
                                                autoComplete="confirm-password"
                                                value={values.confirmPassword}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.confirmPassword && Boolean(errors.confirmPassword)}
                                                helperText={touched.confirmPassword && errors.confirmPassword}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                select
                                                required
                                                fullWidth
                                                id="role"
                                                label={t('signup.role')}
                                                name="role"
                                                value={values.role}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.role && Boolean(errors.role)}
                                                helperText={touched.role && errors.role}
                                            >
                                                <MenuItem value="user">{t('signup.roleUser')}</MenuItem>
                                                <MenuItem value="merchant">{t('signup.roleMerchant')}</MenuItem>
                                            </TextField>
                                        </Grid>

                                        {values.role === 'merchant' && (
                                            <>
                                                <Grid item xs={12}>
                                                    <Divider>
                                                        <Typography variant="body1" color="text.secondary" sx={{ my: 2 }}>
                                                            {t('signup.shopInfo')}
                                                        </Typography>
                                                    </Divider>
                                                </Grid>
                                                <Grid item xs={12} sm={6}>
                                                    <TextField
                                                        required
                                                        fullWidth
                                                        id="shopName"
                                                        label={t('signup.shopName')}
                                                        name="shopName"
                                                        value={values.shopName}
                                                        onChange={handleChange}
                                                        onBlur={handleBlur}
                                                        error={touched.shopName && Boolean(errors.shopName)}
                                                        helperText={touched.shopName && errors.shopName}
                                                    />
                                                </Grid>
                                                <Grid item xs={12} sm={6}>
                                                    <TextField
                                                        required
                                                        fullWidth
                                                        id="shopPhone"
                                                        label={t('signup.shopPhone')}
                                                        name="shopPhone"
                                                        value={values.shopPhone}
                                                        onChange={handleChange}
                                                        onBlur={handleBlur}
                                                        error={touched.shopPhone && Boolean(errors.shopPhone)}
                                                        helperText={touched.shopPhone && errors.shopPhone}
                                                    />
                                                </Grid>
                                                <Grid item xs={12}>
                                                    <TextField
                                                        required
                                                        fullWidth
                                                        id="shopDescription"
                                                        label={t('signup.shopDescription')}
                                                        name="shopDescription"
                                                        multiline
                                                        rows={4}
                                                        value={values.shopDescription}
                                                        onChange={handleChange}
                                                        onBlur={handleBlur}
                                                        error={touched.shopDescription && Boolean(errors.shopDescription)}
                                                        helperText={touched.shopDescription && errors.shopDescription}
                                                    />
                                                </Grid>
                                            </>
                                        )}

                                        <Grid item xs={12}>
                                            <FormControlLabel
                                                control={<Checkbox value="allowExtraEmails" color="primary" />}
                                                label={t('signup.marketing')}
                                            />
                                        </Grid>
                                    </Grid>
                                    <Button
                                        type="submit"
                                        fullWidth
                                        variant="contained"
                                        sx={{ 
                                            mt: 4, 
                                            mb: 2,
                                            py: 1.5,
                                            fontSize: '1rem'
                                        }}
                                    >
                                        {t('signup.signUp')}
                                    </Button>
                                    <Grid container justifyContent="center">
                                        <Grid item>
                                            <Link href="/login" variant="body1" sx={{ 
                                                color: '#00376B', 
                                                textDecoration: 'none',
                                                fontWeight: 500,
                                                '&:hover': {
                                                    textDecoration: 'underline',
                                                }
                                            }}>
                                                {t('signup.haveAccount')}
                                            </Link>
                                        </Grid>
                                    </Grid>
                                </Form>
                            )}
                        </Formik>
                    </Box>
                </Paper>
                <Box sx={{ mt: 2, mb: 4, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                        {t('signup.termsNotice')}
                    </Typography>
                </Box>
                <Footer />
            </Container>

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
    );
}

export default SignUp;
