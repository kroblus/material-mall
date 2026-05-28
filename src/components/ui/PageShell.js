import { Box } from '@mui/material';

const PageShell = ({ children, sx = {} }) => (
    <Box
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
        <Box sx={{ position: 'relative', zIndex: 1 }}>
            {children}
        </Box>
    </Box>
);

export default PageShell;
