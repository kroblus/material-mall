import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Form, Input, InputNumber, Select, Tag, message } from 'antd';
import { Box, Stack, Typography } from '@mui/material';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { Resolver, SubmitHandler } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import apiClient from '../../api/client';
import { asArray, type ApiId } from '../../api/commerce';
import type { ProductPayload } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import { createProduct } from '../../api/products';
import AdminSurface from '../../components/ui/AdminSurface';
import AdminFormLayout, { AdminDetailRow, AdminFormSection, AdminSideCard } from '../../components/ui/AdminFormLayout';
import useMerchantProfile from '../../hooks/useMerchantProfile';
import { formatCurrency } from '../../shared/lib/formatCurrency';

const { TextArea } = Input;

const fallbackImageUrl = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80';

const statusColor: Record<string, string> = {
  Pending: 'gold',
  Approved: 'green',
  Rejected: 'red',
};

interface CategoryView {
  categoryId?: number;
  categoryName?: string;
}

interface MerchantProfileState {
  merchantId?: ApiId | null;
  shopStatus?: string | null;
  reviewNote?: string | null;
  loading?: boolean;
}

interface ProductCreateFormValues {
  name: string;
  price: number;
  description: string;
  category?: number;
  stock: number;
  imageUrl?: string | null;
}

export default function ProductCreate() {
  const navigate = useNavigate();
  const { merchantId, shopStatus, reviewNote, loading: merchantLoading = false } = useMerchantProfile() as MerchantProfileState;
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [categoryError, setCategoryError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const { t, i18n } = useTranslation();
  const canPublish = Boolean(merchantId) && shopStatus === 'Approved';
  const currentShopStatus = shopStatus || 'Pending';
  const shopStatusText = t(`manager.product add.status.${currentShopStatus}`, currentShopStatus);

  const schema = useMemo(() => yup.object({
    name: yup.string().required(t('manager.product add.validation.name', 'Please enter the product name')),
    price: yup.number()
      .required(t('manager.product add.validation.price', 'Please enter the price'))
      .positive(t('manager.product add.validation.pricePositive', 'Price must be a positive number')),
    description: yup.string().required(t('manager.product add.validation.description', 'Please enter a description')),
    category: yup.number().required(t('manager.product add.validation.category', 'Please select a category')),
    stock: yup.number()
      .required(t('manager.product add.validation.stock', 'Please enter the stock quantity'))
      .integer(t('manager.product add.validation.stockInteger', 'Stock must be an integer'))
      .min(0, t('manager.product add.validation.stockMin', 'Stock cannot be negative')),
    imageUrl: yup.string()
      .transform((value) => value || null)
      .url(t('manager.product add.validation.imageUrl', 'Please enter a valid image URL'))
      .nullable(),
  }), [t]);

  const { control, handleSubmit, formState: { errors } } = useForm<ProductCreateFormValues>({
    resolver: yupResolver(schema) as Resolver<ProductCreateFormValues>,
    defaultValues: {
      name: '',
      price: 0,
      description: '',
      category: undefined,
      stock: 0,
      imageUrl: '',
    },
  });

  const watchedValues = useWatch({ control });
  const selectedCategory = useMemo(
    () => categories.find((category) => String(category.categoryId) === String(watchedValues?.category || '')),
    [categories, watchedValues?.category],
  );
  const previewName = watchedValues?.name || t('manager.product add.preview.emptyName', 'New product');
  const previewDescription = watchedValues?.description || t('manager.product add.preview.emptyDescription', 'Description will appear here as you write.');
  const previewImageUrl = watchedValues?.imageUrl || fallbackImageUrl;
  const previewStock = new Intl.NumberFormat(i18n.language || undefined).format(Number(watchedValues?.stock || 0));

  const loadCategories = useCallback(async () => {
    setCategoryError('');
    try {
      const response = await apiClient.get<CategoryView[]>('/api/categories');
      setCategories(asArray<CategoryView>(response.data));
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Categories could not be loaded');
      setCategoryError(errorMessage);
      message.error(errorMessage);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const onFinish: SubmitHandler<ProductCreateFormValues> = async (values) => {
    setSubmitError('');
    try {
      if (!merchantId) {
        const errorMessage = t('manager.product add.status.missingProfile', 'Merchant profile could not be found.');
        setSubmitError(errorMessage);
        message.error(errorMessage);
        return;
      }
      if (!canPublish) {
        const warningMessage = t('manager.product add.status.pendingDescription', 'Product publishing unlocks after an administrator approves your shop.');
        setSubmitError(warningMessage);
        message.warning(warningMessage);
        return;
      }

      const productData: ProductPayload = {
        productName: values.name,
        price: String(values.price),
        description: values.description,
        category: Number(values.category),
        stockQuantity: Number(values.stock),
        productStatus: 'Pending',
        sales: 0,
        productImageUrl: values.imageUrl || fallbackImageUrl,
        merchant: merchantId,
      };

      await createProduct(productData);
      message.success(t('manager.product add.created', 'Product created and sent for review'));
      navigate('/layout/products');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, t('manager.product add.failed', 'Failed to create product'));
      setSubmitError(errorMessage);
      message.error(errorMessage);
    }
  };

  const publishDescription = !merchantId
    ? t('manager.product add.status.missingProfile', 'Merchant profile could not be found.')
    : currentShopStatus === 'Rejected'
      ? (reviewNote || t('manager.product add.status.rejectedDescription', 'Update your shop profile and submit it again before publishing products.'))
      : canPublish
        ? t('manager.product add.status.approvedDescription', 'Products you add will enter administrator review before appearing in the storefront.')
        : t('manager.product add.status.pendingDescription', 'Product publishing unlocks after an administrator approves your shop.');

  const categoryOptions = useMemo(
    () => categories
      .filter((category) => category.categoryId !== undefined)
      .map((category) => ({
        label: category.categoryName || String(category.categoryId),
        value: category.categoryId,
      })),
    [categories],
  );

  return (
    <AdminSurface
      eyebrow={t('manager.product add.eyebrow', 'Catalog')}
      title={t('manager.product add.title')}
      subtitle={t('manager.product add.subtitle', 'Create a product story with clean metadata, pricing, stock, and imagery.')}
      actions={null}
    >
      {(categoryError || submitError) && (
        <Alert
          type={submitError && !canPublish ? 'warning' : 'error'}
          showIcon
          style={{ marginBottom: 16 }}
          message={submitError || categoryError}
        />
      )}

      <AdminFormLayout
        sidebar={(
          <>
            <AdminSideCard
              title={t('manager.product add.status.title', 'Publishing Status')}
              subtitle={t('manager.product add.status.subtitle', 'Shop approval controls whether new products can be submitted.')}
            >
              <Stack spacing={1.5}>
                <Box>
                  <Tag color={statusColor[currentShopStatus] || 'default'}>{shopStatusText}</Tag>
                </Box>
                <Alert
                  type={canPublish ? 'success' : currentShopStatus === 'Rejected' ? 'error' : 'warning'}
                  showIcon
                  message={canPublish
                    ? t('manager.product add.status.ready', 'Ready to submit')
                    : t('manager.product add.status.locked', 'Publishing is locked')}
                  description={publishDescription}
                />
                <Box>
                  <AdminDetailRow label={t('manager.product add.status.merchantId', 'Merchant ID')} value={merchantId || '-'} />
                  <AdminDetailRow label={t('manager.product add.status.reviewPath', 'Review path')} value={t('manager.product add.status.reviewValue', 'Submitted as Pending')} />
                </Box>
              </Stack>
            </AdminSideCard>

            <AdminSideCard
              title={t('manager.product add.preview.title', 'Product Preview')}
              subtitle={t('manager.product add.preview.subtitle', 'A quick storefront-style check before review.')}
            >
              <Stack spacing={1.5}>
                <Box
                  component="img"
                  src={previewImageUrl}
                  alt={previewName}
                  onError={(event: React.SyntheticEvent<HTMLImageElement>) => {
                    event.currentTarget.src = fallbackImageUrl;
                  }}
                  sx={{
                    width: '100%',
                    aspectRatio: '4 / 3',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    display: 'block',
                  }}
                />
                <Stack spacing={0.6}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, overflowWrap: 'anywhere' }}>
                    {previewName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6, overflowWrap: 'anywhere' }}>
                    {previewDescription}
                  </Typography>
                </Stack>
                <Box>
                  <AdminDetailRow label={t('manager.product add.price')} value={formatCurrency(Number(watchedValues?.price || 0), i18n.language)} />
                  <AdminDetailRow label={t('manager.product add.category')} value={selectedCategory?.categoryName || t('manager.product add.preview.noCategory', 'No category selected')} />
                  <AdminDetailRow label={t('manager.product add.stock')} value={previewStock} />
                </Box>
              </Stack>
            </AdminSideCard>
          </>
        )}
      >
        <Form layout="vertical" onFinish={handleSubmit(onFinish)}>
          <AdminFormSection
            title={t('manager.product add.basicTitle', 'Basic Information')}
            subtitle={t('manager.product add.basicSubtitle', 'Name the product and write the customer-facing description.')}
          >
            <Form.Item label={t('manager.product add.name')} validateStatus={errors.name ? 'error' : ''} help={errors.name?.message}>
              <Controller name="name" control={control} render={({ field }) => (
                <Input placeholder={t('manager.product add.enter name')} autoComplete="off" {...field} />
              )} />
            </Form.Item>

            <Form.Item label={t('manager.product add.description')} validateStatus={errors.description ? 'error' : ''} help={errors.description?.message}>
              <Controller name="description" control={control} render={({ field }) => (
                <TextArea rows={5} placeholder={t('manager.product add.enter description')} autoComplete="off" {...field} />
              )} />
            </Form.Item>
          </AdminFormSection>

          <AdminFormSection
            title={t('manager.product add.commerceTitle', 'Commerce Details')}
            subtitle={t('manager.product add.commerceSubtitle', 'Set pricing, category, and available stock for operations.')}
          >
            <Form.Item label={t('manager.product add.price')} validateStatus={errors.price ? 'error' : ''} help={errors.price?.message}>
              <Controller name="price" control={control} render={({ field }) => (
                <InputNumber placeholder={t('manager.product add.enter price')} min={0.01} style={{ width: '100%' }} {...field} />
              )} />
            </Form.Item>

            <Form.Item label={t('manager.product add.category')} validateStatus={errors.category ? 'error' : ''} help={errors.category?.message}>
              <Controller name="category" control={control} render={({ field }) => (
                <Select
                  placeholder={t('manager.product add.select category')}
                  {...field}
                  options={categoryOptions}
                />
              )} />
            </Form.Item>

            <Form.Item label={t('manager.product add.stock')} validateStatus={errors.stock ? 'error' : ''} help={errors.stock?.message}>
              <Controller name="stock" control={control} render={({ field }) => (
                <InputNumber placeholder={t('manager.product add.enter stock')} min={0} precision={0} style={{ width: '100%' }} {...field} />
              )} />
            </Form.Item>
          </AdminFormSection>

          <AdminFormSection
            title={t('manager.product add.mediaTitle', 'Media')}
            subtitle={t('manager.product add.mediaSubtitle', 'Use a clear product image URL. A fallback image is used when this is blank.')}
          >
            <Form.Item label={t('manager.product add.imageUrl', 'Image URL')} validateStatus={errors.imageUrl ? 'error' : ''} help={errors.imageUrl?.message}>
              <Controller name="imageUrl" control={control} render={({ field }) => (
                <Input
                  placeholder="https://example.com/product.jpg"
                  autoComplete="off"
                  {...field}
                  value={field.value || ''}
                />
              )} />
            </Form.Item>
          </AdminFormSection>

          <Box
            sx={{
              display: 'flex',
              justifyContent: { xs: 'stretch', sm: 'flex-end' },
              pt: { xs: 2, md: 3 },
              '& .ant-btn': {
                width: { xs: '100%', sm: 'auto' },
                minWidth: { sm: 184 },
                height: 40,
              },
            }}
          >
            <Button type="primary" htmlType="submit" disabled={!canPublish} loading={merchantLoading}>
              {canPublish ? t('manager.product add.add') : t('manager.product add.status.lockedButton', 'Approval Required')}
            </Button>
          </Box>
        </Form>
      </AdminFormLayout>
    </AdminSurface>
  );
}
