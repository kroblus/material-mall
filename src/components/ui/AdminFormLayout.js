import React from 'react';
import { Box, Divider, Paper, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

const surfaceSx = (theme) => ({
  minWidth: 0,
  borderRadius: '8px',
  border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
  backgroundColor: alpha(theme.palette.background.paper, 0.94),
  boxShadow: '0 18px 42px rgba(31, 72, 64, 0.08)',
});

const AdminFormLayout = ({ children, sidebar }) => {
  const theme = useTheme();

  return (
    <Box
      className="admin-form-layout"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 336px' },
        gap: { xs: 2, md: 2.5 },
        alignItems: 'start',
        maxWidth: 1180,
      }}
    >
      <Paper elevation={0} sx={{ ...surfaceSx(theme), p: { xs: 2, md: 3 } }}>
        {children}
      </Paper>
      {sidebar && (
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          {sidebar}
        </Stack>
      )}
    </Box>
  );
};

export const AdminFormSection = ({ title, subtitle, children }) => {
  const theme = useTheme();

  return (
    <Box
      component="section"
      sx={{
        '& + &': {
          mt: { xs: 2.5, md: 3 },
          pt: { xs: 2.5, md: 3 },
          borderTop: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
        },
      }}
    >
      <Box sx={{ mb: 2 }}>
        <Typography component="h2" variant="h6" sx={{ fontWeight: 800, letterSpacing: 0 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.4, lineHeight: 1.6 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  );
};

export const AdminSideCard = ({ title, subtitle, children }) => {
  const theme = useTheme();

  return (
    <Paper component="section" elevation={0} sx={{ ...surfaceSx(theme), p: 2.25 }}>
      <Stack spacing={subtitle ? 0.5 : 0} sx={{ mb: children ? 1.5 : 0 }}>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800, letterSpacing: 0 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
            {subtitle}
          </Typography>
        )}
      </Stack>
      {children}
    </Paper>
  );
};

export const AdminDetailRow = ({ label, value }) => (
  <>
    <Stack direction="row" spacing={1.5} alignItems="flex-start" justifyContent="space-between">
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          minWidth: 0,
          fontWeight: 700,
          textAlign: 'right',
          overflowWrap: 'anywhere',
        }}
      >
        {value || '-'}
      </Typography>
    </Stack>
    <Divider sx={{ my: 1.1 }} />
  </>
);

export default AdminFormLayout;
