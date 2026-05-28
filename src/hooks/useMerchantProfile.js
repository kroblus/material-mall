import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMerchantByUser } from '../api/merchants';
import { setUser } from '../redux/reducers/userSlice';

const mapMerchant = (value = {}) => ({
  merchantId: value.merchantId || null,
  shopName: value.shopName || '',
  shopStatus: value.shopStatus || 'Pending',
  reviewNote: value.reviewNote || '',
});

const useMerchantProfile = () => {
  const dispatch = useDispatch();
  const { role, user } = useSelector((state) => state.user);
  const userId = user?.userId;
  const merchantId = user?.merchantId;
  const shopName = user?.shopName || '';
  const shopStatus = user?.shopStatus || 'Pending';
  const reviewNote = user?.reviewNote || '';
  const [merchant, setMerchant] = useState(() => ({
    merchantId: merchantId || null,
    shopName,
    shopStatus,
    reviewNote,
  }));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (role !== 'merchant') {
      setMerchant({ merchantId: null, shopName: '', shopStatus: 'Pending', reviewNote: '' });
      return;
    }

    setMerchant(mapMerchant({
      merchantId,
      shopName,
      shopStatus,
      reviewNote,
    }));

    if (!userId) return;

    let isActive = true;
    setLoading(true);
    fetchMerchantByUser(userId)
      .then((response) => {
        if (!isActive) return;
        const nextMerchant = mapMerchant(response);
        setMerchant(nextMerchant);
        const hasChanged = nextMerchant.merchantId !== merchantId
          || nextMerchant.shopName !== shopName
          || nextMerchant.shopStatus !== shopStatus
          || nextMerchant.reviewNote !== reviewNote;
        if (nextMerchant.merchantId && hasChanged) {
          dispatch(setUser({
            role,
            user: {
              ...user,
              ...nextMerchant,
            },
          }));
        }
      })
      .catch((error) => {
        if (isActive) console.error('Error loading merchant profile', error);
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [dispatch, merchantId, reviewNote, role, shopName, shopStatus, user, userId]);

  return {
    ...merchant,
    loading,
  };
};

export default useMerchantProfile;
