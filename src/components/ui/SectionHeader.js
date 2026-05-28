import { Box, Chip, Stack, Typography } from '@mui/material';

const SectionHeader = ({ eyebrow, title, subtitle, action, align = 'left', titleComponent = 'h2', sx = {} }) => (
    <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        alignItems={{ xs: align === 'center' ? 'center' : 'flex-start', md: 'flex-end' }}
        justifyContent="space-between"
        sx={{ mb: 3, textAlign: { xs: align, md: 'left' }, ...sx }}
    >
        <Box sx={{ maxWidth: 680 }}>
            {eyebrow && (
                <Chip
                    label={eyebrow}
                    size="small"
                    sx={{
                        mb: 1.5,
                        borderRadius: 999,
                        bgcolor: 'rgba(31,72,64,0.08)',
                        color: 'primary.main',
                        fontWeight: 800,
                        letterSpacing: 0,
                        textTransform: 'uppercase',
                    }}
                />
            )}
            <Typography
                component={titleComponent}
                variant="h3"
                sx={{ fontSize: { xs: '2rem', md: '3.2rem' }, lineHeight: 1.02, letterSpacing: 0 }}
            >
                {title}
            </Typography>
            {subtitle && (
                <Typography color="text.secondary" sx={{ mt: 1.5, fontSize: '1.02rem', lineHeight: 1.8 }}>
                    {subtitle}
                </Typography>
            )}
        </Box>
        {action && <Box>{action}</Box>}
    </Stack>
);

export default SectionHeader;
