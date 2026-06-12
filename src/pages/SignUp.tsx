import { useState } from 'react';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Link from '@mui/material/Link';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import { ThemeProvider, alpha, useTheme } from '@mui/material/styles';
import Footer from '../components/Footer';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { register } from '../api/auth';
import { getApiErrorMessage } from '../api/errors';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { MenuItem, Paper, Divider, Stack } from '@mui/material';
import Nav from './Nav';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PersonAddAltRoundedIcon from '@mui/icons-material/PersonAddAltRounded';
import theme from '../theme';
import PageShell from '../components/ui/PageShell';
import type { RegisterPayload } from '../api/session';

type SignUpRole = RegisterPayload['role'];

interface SignUpValues {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    address: string;
    password: string;
    confirmPassword: string;
    role: SignUpRole;
    shopName: string;
    shopPhone: string;
    shopDescription: string;
    allowExtraEmails: boolean;
}

const initialValues: SignUpValues = {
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
};

const SignUpContent = () => {
    const { t } = useTranslation();
    const muiTheme = useTheme();

    const validationSchema = Yup.object({
        firstName: Yup.string().required(t('signup.validation.firstNameRequired')),
        lastName: Yup.string().required(t('signup.validation.lastNameRequired')),
        phone: Yup.string().length(11, t('signup.validation.phoneLength')).required(t('signup.validation.phoneRequired')),
        email: Yup.string().email(t('signup.validation.emailInvalid')).required(t('signup.validation.emailRequired')),
        address: Yup.string().required(t('signup.validation.addressRequired')),
        password: Yup.string().min(8, t('signup.validation.passwordMin')).required(t('signup.validation.passwordRequired')),
        confirmPassword: Yup.string().oneOf([Yup.ref('password')], t('signup.validation.passwordMatch')).required(t('signup.validation.confirmPasswordRequired')),
        role: Yup.string().oneOf(['user', 'merchant'], t('signup.validation.roleInvalid')).required(t('signup.validation.roleRequired')),
        shopName: Yup.string().when('role', {
            is: 'merchant',
            then: schema => schema.required(t('signup.validation.shopNameRequired')),
        }),
        shopPhone: Yup.string().when('role', {
            is: 'merchant',
            then: schema => schema.length(11, t('signup.validation.phoneLength')).required(t('signup.validation.shopPhoneRequired')),
        }),
        shopDescription: Yup.string().when('role', {
            is: 'merchant',
            then: schema => schema.required(t('signup.validation.shopDescriptionRequired')),
        })
    });

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [openSnackbar, setOpenSnackbar] = useState(false);

    const handleSubmit = async (values: SignUpValues) => {
        setMessage('');
        setError('');
        const user = {
            firstName: values.firstName,
            lastName: values.lastName,
            phoneNumber: values.phone,
            email: values.email,
            address: values.address,
            password: values.password,
        };

        try {
            await register({
                user,
                role: values.role,
                shopName: values.shopName,
                shopPhone: values.shopPhone,
                shopDescription: values.shopDescription
            });
            setMessage(t('signup.success'));
            setOpenSnackbar(true);
        } catch (signupError) {
            setError(t('signup.error', { message: getApiErrorMessage(signupError, t('signup.checkInfo')) }));
            setOpenSnackbar(true);
        }
    };

    return (
        <PageShell>
            <CssBaseline />
            <Nav setProducts={undefined} />
            <Container component="main" maxWidth="lg" sx={{ py: 5 }}>
                <Grid container spacing={4} alignItems="flex-start">
                    <Grid item xs={12} md={4}>
                        <Box sx={{ position: { md: 'sticky' }, top: { md: 110 }, maxWidth: 360 }}>
                            <Typography variant="overline" color="primary.main" sx={{ fontWeight: 700, letterSpacing: '0.14em' }}>
                                Online Stone
                            </Typography>
                            <Typography variant="h3" sx={{ mt: 1, mb: 2 }}>
                                {t('signup.heroTitle', 'Create your place in the store')}
                            </Typography>
                            <Typography color="text.secondary" sx={{ lineHeight: 1.8 }}>
                                {t('signup.heroSubtitle', 'One account for browsing, checkout, orders, and merchant tools.')}
                            </Typography>
                        </Box>
                    </Grid>

                    <Grid item xs={12} md={8}>
                        <Paper
                            elevation={0}
                            sx={{
                                p: { xs: 3, md: 4 },
                                borderRadius: '8px',
                                border: `1px solid ${alpha(muiTheme.palette.primary.main, 0.12)}`,
                                boxShadow: '0 22px 50px rgba(49, 70, 184, 0.12)',
                                backgroundColor: alpha(muiTheme.palette.background.paper, 0.9),
                                backdropFilter: 'blur(16px)',
                            }}
                        >
                            <Stack alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
                                <Avatar sx={{ bgcolor: 'primary.main', width: 58, height: 58 }}>
                                    <PersonAddAltRoundedIcon />
                                </Avatar>
                                <Typography component="h1" variant="h4">
                                    {t('signup.title')}
                                </Typography>
                            </Stack>

                            <Formik
                                initialValues={initialValues}
                                validationSchema={validationSchema}
                                onSubmit={handleSubmit}
                            >
                                {({ values, errors, touched, handleChange, handleBlur }) => (
                                    <Form noValidate>
                                        <Grid container spacing={3}>
                                            <Grid item xs={12} sm={6}>
                                                <TextField autoComplete="given-name" name="firstName" required fullWidth id="firstName" label={t('signup.firstName')} autoFocus value={values.firstName} onChange={handleChange} onBlur={handleBlur} error={touched.firstName && Boolean(errors.firstName)} helperText={touched.firstName && errors.firstName} />
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <TextField required fullWidth id="lastName" label={t('signup.lastName')} name="lastName" autoComplete="family-name" value={values.lastName} onChange={handleChange} onBlur={handleBlur} error={touched.lastName && Boolean(errors.lastName)} helperText={touched.lastName && errors.lastName} />
                                            </Grid>
                                            <Grid item xs={12}>
                                                <TextField required fullWidth id="phone" label={t('signup.phone')} name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={handleChange} onBlur={handleBlur} error={touched.phone && Boolean(errors.phone)} helperText={touched.phone && errors.phone} />
                                            </Grid>
                                            <Grid item xs={12}>
                                                <TextField required fullWidth id="email" label={t('signup.email')} name="email" type="email" autoComplete="email" value={values.email} onChange={handleChange} onBlur={handleBlur} error={touched.email && Boolean(errors.email)} helperText={touched.email && errors.email} />
                                            </Grid>
                                            <Grid item xs={12}>
                                                <TextField required fullWidth id="address" label={t('signup.address')} name="address" autoComplete="address" value={values.address} onChange={handleChange} onBlur={handleBlur} error={touched.address && Boolean(errors.address)} helperText={touched.address && errors.address} />
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <TextField required fullWidth name="password" label={t('signup.password')} type="password" id="password" autoComplete="new-password" value={values.password} onChange={handleChange} onBlur={handleBlur} error={touched.password && Boolean(errors.password)} helperText={touched.password && errors.password} />
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <TextField required fullWidth name="confirmPassword" label={t('signup.confirmPassword')} type="password" id="confirmPassword" autoComplete="new-password" value={values.confirmPassword} onChange={handleChange} onBlur={handleBlur} error={touched.confirmPassword && Boolean(errors.confirmPassword)} helperText={touched.confirmPassword && errors.confirmPassword} />
                                            </Grid>
                                            <Grid item xs={12}>
                                                <TextField select required fullWidth id="role" label={t('signup.role')} name="role" value={values.role} onChange={handleChange} onBlur={handleBlur} error={touched.role && Boolean(errors.role)} helperText={touched.role && errors.role}>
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
                                                        <TextField required fullWidth id="shopName" label={t('signup.shopName')} name="shopName" value={values.shopName} onChange={handleChange} onBlur={handleBlur} error={touched.shopName && Boolean(errors.shopName)} helperText={touched.shopName && errors.shopName} />
                                                    </Grid>
                                                    <Grid item xs={12} sm={6}>
                                                        <TextField required fullWidth id="shopPhone" label={t('signup.shopPhone')} name="shopPhone" type="tel" autoComplete="tel" value={values.shopPhone} onChange={handleChange} onBlur={handleBlur} error={touched.shopPhone && Boolean(errors.shopPhone)} helperText={touched.shopPhone && errors.shopPhone} />
                                                    </Grid>
                                                    <Grid item xs={12}>
                                                        <TextField required fullWidth id="shopDescription" label={t('signup.shopDescription')} name="shopDescription" multiline rows={4} value={values.shopDescription} onChange={handleChange} onBlur={handleBlur} error={touched.shopDescription && Boolean(errors.shopDescription)} helperText={touched.shopDescription && errors.shopDescription} />
                                                    </Grid>
                                                </>
                                            )}

                                            <Grid item xs={12}>
                                                <FormControlLabel control={<Checkbox name="allowExtraEmails" checked={values.allowExtraEmails} onChange={handleChange} color="primary" />} label={t('signup.marketing')} />
                                            </Grid>
                                        </Grid>

                                        <Button type="submit" fullWidth variant="contained" sx={{ mt: 4, mb: 2, py: 1.35 }}>
                                            {t('signup.signUp')}
                                        </Button>
                                        <Box sx={{ textAlign: 'center' }}>
                                            <Link component={RouterLink} to="/login" variant="body1" underline="hover">
                                                {t('signup.haveAccount')}
                                            </Link>
                                        </Box>
                                    </Form>
                                )}
                            </Formik>
                        </Paper>

                        <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
                            {t('signup.termsNotice')}
                        </Typography>
                    </Grid>
                </Grid>
            </Container>

            <Footer />

            <Snackbar open={openSnackbar} autoHideDuration={6000} onClose={() => setOpenSnackbar(false)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                {openSnackbar ? <Alert onClose={() => setOpenSnackbar(false)} severity={error ? 'error' : 'success'} sx={{ width: '100%' }}>
                    {error || message}
                </Alert> : undefined}
            </Snackbar>
        </PageShell>
    );
};

const SignUp = () => (
    <ThemeProvider theme={theme}>
        <SignUpContent />
    </ThemeProvider>
);

export default SignUp;
