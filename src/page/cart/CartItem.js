import React from 'react';
import { 
    Box, 
    Typography, 
    IconButton, 
    Grid, 
    Paper,
    Card,
    CardMedia
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteIcon from '@mui/icons-material/Delete';
import useImgUrl from "../../hooks/useImgUrl";
import { useTranslation } from "react-i18next";
import { alpha, useTheme } from '@mui/material/styles';

const CartItem = ({ item, onAdd, onRemove }) => {
    const image = useImgUrl(item.id);
    const { t } = useTranslation();
    const theme = useTheme();

    return (
        <Grid container alignItems="center" spacing={2} sx={{ width: '100%' }}>
            <Grid item xs={12} sm={2}>
                <Card 
                    elevation={0} 
                    sx={{ 
                        borderRadius: theme.shape.borderRadius,
                        overflow: 'hidden',
                        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`
                    }}
                >
                    <CardMedia
                        component="img"
                        image={image}
                        alt={item.name}
                        sx={{ 
                            width: '100%',
                            height: { xs: 80, sm: 100 },
                            objectFit: 'cover'
                        }}
                    />
                </Card>
            </Grid>
            <Grid item xs={12} sm={6}>
                <Typography 
                    variant="subtitle1" 
                    fontWeight={500}
                    sx={{ 
                        mb: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical'
                    }}
                >
                    {item.name}
                </Typography>
                <Typography 
                    variant="body2" 
                    color="primary.main"
                    fontWeight="bold"
                >
                    {t('product.price', { price: item.price })}
                </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
                <Box 
                    display="flex" 
                    justifyContent="flex-end" 
                    alignItems="center"
                >
                    <Paper
                        elevation={0}
                        sx={{ 
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                            borderRadius: theme.shape.borderRadius,
                            overflow: 'hidden',
                            mr: 1
                        }}
                    >
                        <IconButton 
                            onClick={() => onRemove(item.id)}
                            color="primary"
                            size="small"
                            disabled={item.quantity <= 1}
                            sx={{ 
                                borderRadius: 0,
                                backgroundColor: item.quantity <= 1 ? alpha(theme.palette.action.disabled, 0.1) : alpha(theme.palette.primary.light, 0.1)
                            }}
                        >
                            <RemoveIcon fontSize="small" />
                        </IconButton>
                        <Typography 
                            sx={{ 
                                px: 2,
                                minWidth: '30px',
                                textAlign: 'center',
                                fontWeight: 'bold' 
                            }}
                        >
                            {item.quantity}
                        </Typography>
                        <IconButton 
                            onClick={() => onAdd(item)}
                            color="primary"
                            size="small"
                            sx={{ 
                                borderRadius: 0,
                                backgroundColor: alpha(theme.palette.primary.light, 0.1)
                            }}
                        >
                            <AddIcon fontSize="small" />
                        </IconButton>
                    </Paper>
                    <IconButton 
                        onClick={() => {
                            // 移除全部
                            for (let i = 0; i < item.quantity; i++) {
                                onRemove(item.id);
                            }
                        }}
                        color="error"
                        size="small"
                        sx={{ 
                            backgroundColor: alpha(theme.palette.error.light, 0.1),
                            '&:hover': {
                                backgroundColor: alpha(theme.palette.error.light, 0.2),
                            }
                        }}
                    >
                        <DeleteIcon fontSize="small" />
                    </IconButton>
                </Box>
            </Grid>
        </Grid>
    );
};

export default CartItem;
