import React, { useEffect, useState } from 'react';

const ProductThumb = ({ src, alt = 'Product', size = 48 }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const baseStyle = {
    width: size,
    height: size,
    borderRadius: 8,
    background: '#eef2f0',
    flex: `0 0 ${size}px`,
  };

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        width={size}
        height={size}
        onError={() => setFailed(true)}
        style={{ ...baseStyle, objectFit: 'cover' }}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={`${alt} image unavailable`}
      style={{
        ...baseStyle,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#66736f',
        fontSize: 10,
        fontWeight: 700,
        lineHeight: 1.1,
        textAlign: 'center',
      }}
    >
      No image
    </span>
  );
};

export default ProductThumb;
