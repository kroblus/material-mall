import React from 'react';
import { Box, Chip, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

const AdminSurface = ({ eyebrow = 'Studio', title, subtitle, actions, children }) => {
  const theme = useTheme();

  return (
    <Box
      component="section"
      className="admin-surface"
      sx={{
        p: { xs: 2, md: 3 },
        minWidth: 0,
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        alignItems={{ xs: 'flex-start', md: 'center' }}
        justifyContent="space-between"
        sx={{
          mb: 2.5,
          pb: 2,
          borderBottom: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
        }}
      >
        <Box sx={{ maxWidth: 720 }}>
          <Chip label={eyebrow} size="small" color="primary" variant="outlined" sx={{ mb: 1.2, borderRadius: 1 }} />
          <Typography
            component="h1"
            variant="h4"
            sx={{
              fontSize: 30,
              fontFamily: theme.typography.fontFamily,
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: 0,
              textWrap: 'balance',
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography color="text.secondary" sx={{ mt: 0.8, lineHeight: 1.7 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {actions && <Box>{actions}</Box>}
      </Stack>
      {children}
    </Box>
  );
};

export default AdminSurface;
