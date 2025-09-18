import React, {useState} from 'react';
import {
    Container,
    Box,
    Paper,
    Typography,
    Grid,
    Button,
    TextField,
    IconButton, Snackbar,
    Avatar,
    Divider
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import {styled} from '@mui/system';
import Nav from "./Nav";
import Footer from "../component/Footer";
import {useDispatch, useSelector} from "react-redux";
import axios from "axios";
import {useNavigate} from "react-router-dom";
import {clearUser, setUser} from "../redux/reducers/userSlice";
import Alert from "@mui/material/Alert";
import { useTranslation } from 'react-i18next';

const StyledPaper = styled(Paper)(({theme}) => ({
    padding: theme.spacing(5),
    margin: theme.spacing(2),
    borderRadius: 16,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
    color: theme.palette.text.primary,
    backgroundColor: '#ffffff',
}));

const StyledTextField = styled(TextField)(({theme}) => ({
    marginBottom: theme.spacing(2),
    '& .MuiOutlinedInput-root': {
        borderRadius: 8,
        '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#dbdbdb',
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: '#833AB4',
        },
    },
    '& .MuiInputLabel-root.Mui-focused': {
        color: '#833AB4',
    }
}));

const ProfileAvatar = styled(Avatar)(({theme}) => ({
    width: 120,
    height: 120,
    margin: '0 auto 20px auto',
    border: '2px solid #ffffff',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
}));

const EditButton = styled(IconButton)(({theme}) => ({
    color: '#833AB4',
    '&:hover': {
        backgroundColor: 'rgba(131, 58, 180, 0.05)',
    }
}));

const LogoutButton = styled(Button)(({theme}) => ({
    marginTop: theme.spacing(4),
    backgroundColor: '#833AB4',
    backgroundImage: 'linear-gradient(45deg, #833AB4, #FD1D1D, #FCAF45)',
    color: 'white',
    borderRadius: 8,
    padding: '10px 24px',
    fontWeight: 'bold',
    textTransform: 'none',
    '&:hover': {
        boxShadow: '0 4px 12px rgba(131, 58, 180, 0.3)',
        backgroundPosition: 'right center',
    },
}));

const AvatarContainer = styled(Box)(({theme}) => ({
    position: 'relative',
    marginBottom: theme.spacing(3),
}));

const CameraButton = styled(IconButton)(({theme}) => ({
    position: 'absolute',
    bottom: 0,
    right: '50%',
    transform: 'translateX(30px)',
    backgroundColor: 'white',
    border: '1px solid #dbdbdb',
    '&:hover': {
        backgroundColor: '#f8f8f8',
    }
}));

const SectionTitle = styled(Typography)(({theme}) => ({
    fontWeight: 600,
    color: '#262626',
    marginBottom: theme.spacing(3),
}));

const UserProfile = () => {
    const {user} = useSelector(state => state.user);
    const [name, setName] = useState(user.firstName + ' ' + user.lastName);
    const [phone, setPhone] = useState(user.phoneNumber);
    const [email, setEmail] = useState(user.email);
    const [password, setPassword] = useState(user.password);
    const [address, setAddress] = useState(user.address);
    const [snackbarOpen, setSnackbarOpen] = useState(false);
    const [snackbarMessage, setSnackbarMessage] = useState('');
    const [snackbarSeverity, setSnackbarSeverity] = useState('success');
    const {t} = useTranslation();

    const navigate = useNavigate();
    const dispatch = useDispatch();

    const handleUpdate = async (field, value) => {
        try {
            console.log(user)
            console.log(user.userId)
            console.log(field)
            console.log(value)
            const response = await axios.put(`http://localhost:8080/mall/${user.userId}`, {field, value});
            if (response.status === 200) {
                setSnackbarMessage(t('profile.success'));
                setSnackbarSeverity('success');
                setSnackbarOpen(true);
            }
        } catch (error) {
            setSnackbarMessage(t('profile.error'));
            setSnackbarSeverity('error');
            setSnackbarOpen(true);
            console.error('Error updating user info', error);
        }
    };

    const handleLogout = () => {
        dispatch(clearUser());
        localStorage.removeItem('userToken');

        navigate('/login');
    };

    const handleSnackbarClose = () => {
        setSnackbarOpen(false);
    };

    return (
        <>
            <Nav/>
            <Container maxWidth="sm">
                <Box sx={{display: 'flex', flexDirection: 'column', alignItems: 'center', my: 5}}>
                    <StyledPaper elevation={3}>
                        <AvatarContainer>
                            <ProfileAvatar
                                src={user.avatar || `https://ui-avatars.com/api/?name=${name.split(' ').join('+')}&background=random`}
                                alt={name}
                            />
                            <CameraButton size="small">
                                <CameraAltOutlinedIcon fontSize="small" />
                            </CameraButton>
                        </AvatarContainer>
                        
                        <SectionTitle variant="h5" align="center">
                            {t('profile.title')}
                        </SectionTitle>
                        
                        <Divider sx={{ mb: 4 }} />
                        
                        <Grid container spacing={3}>
                            <Grid item xs={12} sm={6}>
                                <StyledTextField
                                    fullWidth
                                    variant="outlined"
                                    label={t('profile.name')}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    InputProps={{
                                        endAdornment: (
                                            <EditButton onClick={() => handleUpdate('name', name)}>
                                                <EditIcon />
                                            </EditButton>
                                        ),
                                    }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <StyledTextField
                                    fullWidth
                                    variant="outlined"
                                    label={t('profile.phone')}
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    InputProps={{
                                        endAdornment: (
                                            <EditButton onClick={() => handleUpdate('phone', phone)}>
                                                <EditIcon />
                                            </EditButton>
                                        ),
                                    }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <StyledTextField
                                    fullWidth
                                    variant="outlined"
                                    label={t('profile.email')}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    InputProps={{
                                        endAdornment: (
                                            <EditButton onClick={() => handleUpdate('email', email)}>
                                                <EditIcon />
                                            </EditButton>
                                        ),
                                    }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <StyledTextField
                                    fullWidth
                                    variant="outlined"
                                    label={t('profile.password')}
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    InputProps={{
                                        endAdornment: (
                                            <EditButton onClick={() => handleUpdate('password', password)}>
                                                <EditIcon />
                                            </EditButton>
                                        ),
                                    }}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <StyledTextField
                                    fullWidth
                                    variant="outlined"
                                    label={t('profile.address')}
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    InputProps={{
                                        endAdornment: (
                                            <EditButton onClick={() => handleUpdate('address', address)}>
                                                <EditIcon />
                                            </EditButton>
                                        ),
                                    }}
                                />
                            </Grid>
                        </Grid>
                        <Box sx={{display: 'flex', justifyContent: 'center'}}>
                            <LogoutButton onClick={handleLogout}>
                                {t('profile.logout')}
                            </LogoutButton>
                        </Box>
                    </StyledPaper>
                </Box>
                <Snackbar
                    open={snackbarOpen}
                    autoHideDuration={6000}
                    onClose={handleSnackbarClose}
                >
                    <Alert onClose={handleSnackbarClose} severity={snackbarSeverity} sx={{width: '100%', borderRadius: 2}}>
                        {snackbarMessage}
                    </Alert>
                </Snackbar>
            </Container>
            <Footer/>
        </>
    );
};

export default UserProfile;
