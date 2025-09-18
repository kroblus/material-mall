import { Card } from "@mui/material";
import Box from "@mui/material/Box";
import { useTheme } from '@mui/material/styles';

const ImageCard = ({ imgSrc }) => {
  const theme = useTheme();

  return (
    <Box 
      sx={{ 
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'center',
        width: '100%'
      }}
    >
      <Card 
        sx={{ 
          width: '100%',
          maxWidth: 700,
          borderRadius: theme.shape.borderRadius * 2,
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.15)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          '&:hover': {
            transform: 'scale(1.01)',
            boxShadow: '0 15px 35px rgba(0, 0, 0, 0.2)',
          }
        }} 
        elevation={0}
      >
        <img 
          src={imgSrc} 
          alt="carousel" 
          style={{ 
            width: '100%', 
            height: 'auto',
            display: 'block',
            objectFit: 'cover'
          }}
        />
      </Card>
    </Box>
  );
}

export default ImageCard;