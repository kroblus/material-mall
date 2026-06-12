import { createMerchantCoupon, fetchMerchantCoupons, updateMerchantCoupon } from '../../api/coupons';
import AdminSurface from '../../components/ui/AdminSurface';
import CouponTable from './CouponTable';
import { useTranslation } from 'react-i18next';

export default function MerchantCoupons() {
  const { t } = useTranslation();

  return (
    <AdminSurface
      eyebrow={t('manager.merchantCoupons.eyebrow', 'Promotions')}
      title={t('manager.merchantCoupons.title', 'Store coupons')}
      subtitle={t(
        'manager.merchantCoupons.subtitle',
        'Create one store-funded discount per shopper checkout. The quote engine automatically selects the strongest eligible coupon.',
      )}
      actions={null}
    >
      <CouponTable
        loadCoupons={fetchMerchantCoupons}
        createCoupon={createMerchantCoupon}
        updateCoupon={updateMerchantCoupon}
      />
    </AdminSurface>
  );
}
