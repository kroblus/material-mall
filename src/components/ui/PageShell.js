import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';

const PageShell = ({ children, sx = {} }) => {
    const { t } = useTranslation();

    return (
        <Box
            component="main"
            sx={{
                minHeight: '100vh',
                position: 'relative',
                overflow: 'hidden',
                background: 'linear-gradient(180deg, rgba(249,246,239,0.98) 0%, rgba(246,241,231,1) 100%)',
                '&::before': {
                    content: '""',
                    position: 'fixed',
                    inset: 0,
                    pointerEvents: 'none',
                    opacity: 0.55,
                    backgroundImage:
                        'linear-gradient(rgba(33,28,23,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(33,28,23,0.032) 1px, transparent 1px)',
                    backgroundSize: '72px 72px, 72px 72px',
                },
                ...sx,
            }}
        >
            <Box
                component="a"
                href="#page-content"
                sx={{
                    position: 'fixed',
                    left: 16,
                    top: 12,
                    zIndex: 9999,
                    transform: 'translateY(-180%)',
                    '&:focus': {
                        transform: 'translateY(0)',
                        backgroundColor: 'background.paper',
                        p: 1,
                    },
                }}
            >
                {t('common.skipToMain', 'Skip to main content')}
            </Box>
            <Box id="page-content" tabIndex={-1} sx={{ position: 'relative', zIndex: 1 }}>
                {children}
            </Box>
        </Box>
    );
};

export default PageShell;
