import { Link, Typography, Box, Container, Divider, IconButton } from "@mui/material";
import GitHubIcon from '@mui/icons-material/GitHub';
import { useTheme, alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

const Copyright = () => {
    const theme = useTheme();
    const { t } = useTranslation();
    
    return (
        <Box
            sx={{
                py: 4,
                mt: 5,
                backgroundColor: alpha(theme.palette.primary.light, 0.05),
                borderTop: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                borderRadius: `${theme.shape.borderRadius * 2}px ${theme.shape.borderRadius * 2}px 0 0`
            }}
        >
            <Container maxWidth="lg">
                <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" color="primary.main" fontWeight="bold" mb={{ xs: 2, md: 0 }}>
                        {t('footer.title', 'Online Stone')}
                    </Typography>
                    
                    <Box>
                        <IconButton
                            href="https://github.com/kroblus/material-ui-mall"
                            target="_blank"
                            color="primary"
                            aria-label="github"
                        >
                            <GitHubIcon />
                        </IconButton>
                    </Box>
                </Box>
                
                <Divider sx={{ mb: 2 }} />
                
                <Typography variant="body2" color="text.secondary" align="center">
                    {t('footer.copyright', 'YingZhe Jiang © ')}
                    <Link 
                        color="primary"
                        href="https://github.com/kroblus/material-ui-mall"
                        underline="hover"
                        target="_blank"
                    >
                        {t('footer.title', 'Online Stone')}
                    </Link>{' '}
                    {new Date().getFullYear()}
                </Typography>
            </Container>
        </Box>
    );
}

export default Copyright;