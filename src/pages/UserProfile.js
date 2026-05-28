import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Avatar,
    Box,
    Button,
    Chip,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Grid,
    Paper,
    Snackbar,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import { alpha, ThemeProvider, useTheme } from '@mui/material/styles';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import LockResetRoundedIcon from '@mui/icons-material/LockResetRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import Nav from './Nav';
import Footer from '../components/Footer';
import { useDispatch, useSelector } from 'react-redux';
import apiClient from '../api/client';
import { useNavigate } from 'react-router-dom';
import { clearUser, setUser } from '../redux/reducers/userSlice';
import { useTranslation } from 'react-i18next';
import theme from '../theme';
import PageShell from '../components/ui/PageShell';
import SectionHeader from '../components/ui/SectionHeader';

const buildProfile = (source = {}) => ({
    name: [source.firstName, source.lastName].filter(Boolean).join(' '),
    phone: source.phoneNumber || '',
    email: source.email || '',
    address: source.address || '',
});

const UserProfileContent = () => {
    const { user, role } = useSelector((state) => state.user);
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const muiTheme = useTheme();
    const [profile, setProfile] = useState(buildProfile(user));
    const [baseline, setBaseline] = useState(buildProfile(user));
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const [passwordOpen, setPasswordOpen] = useState(false);
    const [passwordForm, setPasswordForm] = useState({ password: '', confirmPassword: '' });
    const [passwordError, setPasswordError] = useState('');
    const [snackbar, setSnackbar] = useState(null);

    useEffect(() => {
        if (!user?.userId) {
            navigate('/login');
            return;
        }

        const nextProfile = buildProfile(user);
        setBaseline(nextProfile);
        if (!editing) setProfile(nextProfile);
    }, [editing, navigate, user]);

    const initials = useMemo(() => (
        profile.name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join('')
            .toUpperCase() || 'U'
    ), [profile.name]);

    const isDirty = JSON.stringify(profile) !== JSON.stringify(baseline);

    const updateField = (field) => (event) => {
        const value = event.target.value;
        setProfile((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: '' }));
    };

    const validateProfile = () => {
        const nextErrors = {};
        if (!profile.name.trim()) nextErrors.name = t('profile.validation.nameRequired', 'Name is required.');
        if (!profile.email.trim() || !profile.email.includes('@')) {
            nextErrors.email = t('profile.validation.emailInvalid', 'Enter a valid email address.');
        }
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSave = async () => {
        if (!validateProfile()) return;
        if (!isDirty) {
            setEditing(false);
            return;
        }

        const changes = [
            { key: 'name', value: profile.name, previous: baseline.name },
            { key: 'phone', value: profile.phone, previous: baseline.phone },
            { key: 'email', value: profile.email, previous: baseline.email },
            { key: 'address', value: profile.address, previous: baseline.address },
        ].filter((item) => item.value !== item.previous);

        setSaving(true);
        try {
            let updatedUser = user;
            for (const change of changes) {
                const response = await apiClient.patch(`/api/users/${user.userId}/profile`, { field: change.key, value: change.value });
                updatedUser = response.data;
            }
            dispatch(setUser({ role, user: updatedUser }));
            const nextProfile = buildProfile(updatedUser);
            setBaseline(nextProfile);
            setProfile(nextProfile);
            setEditing(false);
            setSnackbar({ severity: 'success', message: t('profile.success', 'Update successful') });
        } catch (error) {
            console.error('Error updating user info', error);
            setSnackbar({ severity: 'error', message: t('profile.error', 'Error updating user info') });
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        setProfile(baseline);
        setErrors({});
        setEditing(false);
    };

    const handlePasswordSave = async () => {
        if (passwordForm.password.length < 8) {
            setPasswordError(t('signup.validation.passwordMin', 'Password must be at least 8 characters'));
            return;
        }
        if (passwordForm.password !== passwordForm.confirmPassword) {
            setPasswordError(t('signup.validation.passwordMatch', 'Passwords must match'));
            return;
        }

        setSaving(true);
        try {
            const response = await apiClient.patch(`/api/users/${user.userId}/profile`, { field: 'password', value: passwordForm.password });
            dispatch(setUser({ role, user: response.data }));
            setPasswordOpen(false);
            setPasswordForm({ password: '', confirmPassword: '' });
            setPasswordError('');
            setSnackbar({ severity: 'success', message: t('profile.passwordUpdated', 'Password updated') });
        } catch (error) {
            console.error('Error updating password', error);
            setPasswordError(t('profile.error', 'Error updating user info'));
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        dispatch(clearUser());
        localStorage.removeItem('userToken');
        navigate('/login');
    };

    return (
        <PageShell>
            <Nav />
            <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
                <SectionHeader
                    eyebrow={t('profile.eyebrow', 'Account')}
                    title={t('profile.title', 'Profile')}
                    titleComponent="h1"
                    subtitle={t('profile.subtitle', 'Keep your contact details ready for checkout and order updates.')}
                    action={editing ? (
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
                            <Button variant="outlined" onClick={handleCancel} disabled={saving}>
                                {t('profile.cancel', 'Cancel')}
                            </Button>
                            <Button variant="contained" startIcon={<SaveRoundedIcon />} onClick={handleSave} disabled={saving}>
                                {saving ? t('profile.saving', 'Saving...') : t('profile.save', 'Save changes')}
                            </Button>
                        </Stack>
                    ) : (
                        <Button variant="contained" startIcon={<EditRoundedIcon />} onClick={() => setEditing(true)}>
                            {t('profile.edit', 'Edit profile')}
                        </Button>
                    )}
                />

                <Grid container spacing={3}>
                    <Grid item xs={12} md={4}>
                        <Paper
                            elevation={0}
                            sx={{
                                p: 3,
                                height: '100%',
                                borderRadius: '8px',
                                border: `1px solid ${alpha(muiTheme.palette.primary.main, 0.12)}`,
                                background: alpha(muiTheme.palette.background.paper, 0.82),
                            }}
                        >
                            <Stack spacing={2.2} alignItems="flex-start">
                                <Avatar
                                    sx={{
                                        width: 92,
                                        height: 92,
                                        bgcolor: 'primary.main',
                                        color: 'primary.contrastText',
                                        fontSize: '2rem',
                                        fontWeight: 900,
                                    }}
                                >
                                    {initials}
                                </Avatar>
                                <Box>
                                    <Typography variant="h4">{profile.name || t('dashboard.customer', 'Customer')}</Typography>
                                    <Typography color="text.secondary" sx={{ mt: 0.8, lineHeight: 1.7 }}>
                                        {profile.email}
                                    </Typography>
                                </Box>
                                <Chip icon={<PersonRoundedIcon />} label={role || 'user'} color="primary" variant="outlined" />
                                <Divider flexItem />
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    startIcon={<LockResetRoundedIcon />}
                                    onClick={() => setPasswordOpen(true)}
                                >
                                    {t('profile.changePassword', 'Change password')}
                                </Button>
                                <Button
                                    fullWidth
                                    color="error"
                                    variant="outlined"
                                    startIcon={<LogoutRoundedIcon />}
                                    onClick={handleLogout}
                                >
                                    {t('profile.logout', 'Logout')}
                                </Button>
                            </Stack>
                        </Paper>
                    </Grid>

                    <Grid item xs={12} md={8}>
                        <Paper
                            elevation={0}
                            sx={{
                                p: { xs: 2.5, md: 3 },
                                borderRadius: '8px',
                                border: `1px solid ${alpha(muiTheme.palette.primary.main, 0.12)}`,
                                background: alpha(muiTheme.palette.background.paper, 0.82),
                            }}
                        >
                            <Grid container spacing={2.5}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        label={t('profile.name', 'Name')}
                                        value={profile.name}
                                        onChange={updateField('name')}
                                        disabled={!editing || saving}
                                        error={Boolean(errors.name)}
                                        helperText={errors.name}
                                        autoComplete="name"
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        label={t('profile.phone', 'Phone')}
                                        value={profile.phone}
                                        onChange={updateField('phone')}
                                        disabled={!editing || saving}
                                        autoComplete="tel"
                                        type="tel"
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField
                                        fullWidth
                                        label={t('profile.email', 'Email')}
                                        value={profile.email}
                                        onChange={updateField('email')}
                                        disabled={!editing || saving}
                                        error={Boolean(errors.email)}
                                        helperText={errors.email}
                                        autoComplete="email"
                                        type="email"
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField
                                        fullWidth
                                        label={t('profile.address', 'Address')}
                                        value={profile.address}
                                        onChange={updateField('address')}
                                        disabled={!editing || saving}
                                        autoComplete="street-address"
                                        multiline
                                        minRows={3}
                                    />
                                </Grid>
                            </Grid>
                        </Paper>
                    </Grid>
                </Grid>
            </Container>

            <Dialog open={passwordOpen} onClose={() => setPasswordOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle>{t('profile.changePassword', 'Change password')}</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        {passwordError && <Alert severity="error">{passwordError}</Alert>}
                        <TextField
                            fullWidth
                            label={t('profile.newPassword', 'New password')}
                            type="password"
                            value={passwordForm.password}
                            onChange={(event) => {
                                setPasswordError('');
                                setPasswordForm((current) => ({ ...current, password: event.target.value }));
                            }}
                            autoComplete="new-password"
                        />
                        <TextField
                            fullWidth
                            label={t('profile.confirmPassword', 'Confirm password')}
                            type="password"
                            value={passwordForm.confirmPassword}
                            onChange={(event) => {
                                setPasswordError('');
                                setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }));
                            }}
                            autoComplete="new-password"
                        />
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 3 }}>
                    <Button onClick={() => setPasswordOpen(false)} disabled={saving}>
                        {t('profile.cancel', 'Cancel')}
                    </Button>
                    <Button variant="contained" onClick={handlePasswordSave} disabled={saving}>
                        {saving ? t('profile.saving', 'Saving...') : t('profile.savePassword', 'Save password')}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={Boolean(snackbar)}
                autoHideDuration={5000}
                onClose={() => setSnackbar(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                {snackbar && (
                    <Alert onClose={() => setSnackbar(null)} severity={snackbar.severity} sx={{ width: '100%', borderRadius: '8px' }}>
                        {snackbar.message}
                    </Alert>
                )}
            </Snackbar>
            <Footer />
        </PageShell>
    );
};

const UserProfile = () => (
    <ThemeProvider theme={theme}>
        <UserProfileContent />
    </ThemeProvider>
);

export default UserProfile;
