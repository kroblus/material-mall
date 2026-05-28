import { useEffect, useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ImageNotSupportedOutlinedIcon from '@mui/icons-material/ImageNotSupportedOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import { useTranslation } from 'react-i18next';

const ProductImage = ({
  src,
  alt,
  label,
  category,
  loading = 'lazy',
  fit = 'cover',
  sx = {},
  imgSx = {},
  fallbackSx = {},
}) => {
  const [failed, setFailed] = useState(false);
  const theme = useTheme();
  const { t } = useTranslation();

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = Boolean(src) && !failed;
  const fallbackLabel = label || alt || t('product.imageUnavailable', 'Product image');

  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        bgcolor: alpha(theme.palette.primary.main, 0.07),
        ...sx,
      }}
    >
      {showImage ? (
        <Box
          component="img"
          src={src}
          alt={alt || fallbackLabel}
          loading={loading}
          onError={() => setFailed(true)}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: fit,
            display: 'block',
            ...imgSx,
          }}
        />
      ) : (
        <Stack
          role="img"
          aria-label={t('product.imageUnavailableFor', '{{name}} image unavailable', { name: fallbackLabel })}
          alignItems="center"
          justifyContent="center"
          spacing={1.4}
          sx={{
            width: '100%',
            height: '100%',
            minHeight: 'inherit',
            p: 2.5,
            textAlign: 'center',
            color: 'primary.main',
            background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.08)}, ${alpha(theme.palette.secondary.main, 0.11)})`,
            ...fallbackSx,
          }}
        >
          <Box
            sx={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              bgcolor: alpha(theme.palette.background.paper, 0.78),
              border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
            }}
          >
            <ImageNotSupportedOutlinedIcon />
          </Box>
          <Box>
            {category && (
              <Typography variant="overline" sx={{ display: 'block', color: 'text.secondary', letterSpacing: 0 }}>
                {category}
              </Typography>
            )}
            <Typography fontWeight={900} sx={{ color: 'text.primary', lineHeight: 1.25 }}>
              {fallbackLabel}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('product.imageUnavailable', 'Image unavailable')}
            </Typography>
          </Box>
          <Inventory2OutlinedIcon sx={{ opacity: 0.35 }} />
        </Stack>
      )}
    </Box>
  );
};

export default ProductImage;
