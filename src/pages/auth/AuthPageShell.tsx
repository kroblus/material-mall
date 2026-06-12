import type { ReactNode } from 'react';
import { Box, Container, Paper, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import PageShell from '../../components/ui/PageShell';
import Nav from '../Nav';

interface AuthPageShellProps {
  eyebrow: ReactNode;
  title: ReactNode;
  subtitle: ReactNode;
  children: ReactNode;
}

export default function AuthPageShell({ eyebrow, title, subtitle, children }: AuthPageShellProps) {
  const theme = useTheme();

  return (
    <PageShell>
      <Nav setProducts={undefined} />
      <Container component="main" maxWidth="sm" sx={{ py: { xs: 4, md: 8 } }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 4 },
            borderRadius: '8px',
            border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
            boxShadow: '0 22px 50px rgba(49, 70, 184, 0.12)',
          }}
        >
          <Stack spacing={1.5} sx={{ mb: 3 }}>
            <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: '0.14em' }}>
              {eyebrow}
            </Typography>
            <Typography component="h1" variant="h4">{title}</Typography>
            <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>{subtitle}</Typography>
          </Stack>
          <Box>{children}</Box>
        </Paper>
      </Container>
    </PageShell>
  );
}
