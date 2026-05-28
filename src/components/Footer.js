import { Box, Button, Container, Link, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import GitHubIcon from '@mui/icons-material/GitHub';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router-dom';

const Footer = () => {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Box
      component="footer"
      sx={{
        mt: { xs: 5, md: 8 },
        py: { xs: 4, md: 5 },
        borderTop: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={3}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
          >
            <Box sx={{ maxWidth: 520 }}>
              <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
                <StorefrontRoundedIcon color="primary" />
                <Typography variant="h5">{t('footer.title', 'Online Stone')}</Typography>
              </Stack>
              <Typography color="text.secondary" sx={{ lineHeight: 1.8 }}>
                {t('home.heroSubtitle', 'A sharper storefront for useful, considered products.')}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="center">
              <Button
                component={RouterLink}
                to="/"
                variant="outlined"
                sx={{ whiteSpace: 'nowrap', minWidth: 'max-content', px: 3 }}
              >
                {t('home.title', 'Mall')}
              </Button>
              <Button
                component={Link}
                href="https://github.com/kroblus/material-ui-mall"
                target="_blank"
                rel="noreferrer"
                variant="contained"
                startIcon={<GitHubIcon />}
                underline="none"
                sx={{ whiteSpace: 'nowrap', minWidth: 'max-content', px: 3 }}
              >
                GitHub
              </Button>
            </Stack>
          </Stack>

          <Box sx={{ height: 1, bgcolor: alpha(theme.palette.primary.main, 0.10) }} />
          <Typography variant="body2" color="text.secondary">
            {t('footer.copyright', 'YingZhe Jiang © ')}
            {new Date().getFullYear()} · {t('footer.title', 'Online Stone')}
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
};

export default Footer;
