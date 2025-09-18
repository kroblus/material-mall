import React from 'react';
import { Carousel } from 'antd';
import useImgUrl from "../hooks/useImgUrl";
import ImageCard from "../component/ImageCard";
import { Box, Paper, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

const Carousels = () => {
    const img1 = useImgUrl('b');
    const img2 = useImgUrl('e');
    const img3 = useImgUrl('j');
    const theme = useTheme();
    const { t } = useTranslation();

    const carouselStyle = {
        marginTop: '20px',
        marginBottom: '40px',
        borderRadius: theme.shape.borderRadius * 2,
        overflow: 'hidden',
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)'
    };

    return (
        <Box sx={{ position: 'relative' }}>
            <Carousel style={carouselStyle} effect="fade" autoplay dots={{ className: 'custom-dots' }}>
                <div align='center'>
                    <ImageCard imgSrc={img1} />
                </div>
                <div align='center'>
                    <ImageCard imgSrc={img2} />
                </div>
                <div align='center'>
                    <ImageCard imgSrc={img3} />
                </div>
            </Carousel>
        </Box>
    );
}

export default Carousels;