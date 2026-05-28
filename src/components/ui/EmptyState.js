import { Box, Button, Paper, Typography } from '@mui/material';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';

const EmptyState = ({ title, subtitle, actionLabel, onAction, action, icon }) => (
    <Paper
        elevation={0}
        sx={{
            py: 8,
            px: 3,
            textAlign: 'center',
            borderRadius: '8px',
            border: '1px dashed rgba(33,28,23,0.22)',
            bgcolor: 'rgba(255,252,245,0.68)',
        }}
    >
        <Box sx={{ color: 'primary.main', mb: 2 }}>
            {icon || <SearchOffRoundedIcon sx={{ fontSize: 58 }} />}
        </Box>
        <Typography variant="h5" sx={{ mb: 1 }}>
            {title}
        </Typography>
        {subtitle && (
            <Typography color="text.secondary" sx={{ maxWidth: 420, mx: 'auto', lineHeight: 1.7 }}>
                {subtitle}
            </Typography>
        )}
        {action ? (
            <Box sx={{ mt: 3 }}>{action}</Box>
        ) : (actionLabel && (
            <Button variant="contained" sx={{ mt: 3 }} onClick={onAction}>
                {actionLabel}
            </Button>
        ))}
    </Paper>
);

export default EmptyState;
