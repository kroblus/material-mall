import React, { useCallback, useEffect, useState } from 'react';
import { Button, Empty, Form, Input, InputNumber, Popconfirm, Rate, Select, Space, Table, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import AdminSurface from '../../components/ui/AdminSurface';
import { deleteReview, fetchReviews } from '../../api/reviews';

const formatDateTime = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
};

const CommentManagement = () => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const ratingOptions = [5, 4, 3, 2, 1].map((value) => ({
    label: t('reviews.admin.stars', '{{count}} stars', { count: value }),
    value,
  }));

  const loadReviews = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const items = await fetchReviews(params);
      setReviews(items || []);
    } catch (error) {
      message.error(error.response?.data?.message || t('reviews.admin.loadFailed', 'Reviews could not be loaded'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSearch = (values) => {
    loadReviews(values);
  };

  const handleReset = () => {
    form.resetFields();
    loadReviews();
  };

  const handleDelete = async (reviewId) => {
    try {
      await deleteReview(reviewId);
      message.success(t('reviews.admin.deleted', 'Review deleted'));
      await loadReviews(form.getFieldsValue());
    } catch (error) {
      message.error(error.response?.data?.message || t('reviews.admin.deleteFailed', 'Review could not be deleted'));
    }
  };

  const columns = [
    {
      title: t('reviews.admin.product', 'Product'),
      dataIndex: 'productName',
      key: 'productName',
      width: 220,
      render: (value, record) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{value || '-'}</Typography.Text>
          <Typography.Text type="secondary">#{record.product}</Typography.Text>
        </Space>
      ),
    },
    {
      title: t('reviews.admin.user', 'User'),
      key: 'user',
      width: 220,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Typography.Text>{record.userName || '-'}</Typography.Text>
          <Typography.Text type="secondary">{record.userEmail || `#${record.user}`}</Typography.Text>
        </Space>
      ),
    },
    {
      title: t('reviews.admin.rating', 'Rating'),
      dataIndex: 'rating',
      key: 'rating',
      width: 150,
      render: (value) => <Rate disabled value={Number(value || 0)} />,
    },
    {
      title: t('reviews.admin.comment', 'Comment'),
      dataIndex: 'reviewText',
      key: 'reviewText',
      width: 360,
      render: (value) => (
        <Typography.Paragraph ellipsis={{ rows: 3, expandable: true, symbol: t('common.more', 'more') }} style={{ marginBottom: 0 }}>
          {value || '-'}
        </Typography.Paragraph>
      ),
    },
    {
      title: t('reviews.admin.date', 'Date'),
      dataIndex: 'reviewDate',
      key: 'reviewDate',
      width: 180,
      render: formatDateTime,
    },
    {
      title: t('manager.product list.actions', 'Actions'),
      key: 'actions',
      width: 120,
      render: (_, record) => (
        <Popconfirm
          title={t('reviews.admin.confirmDelete', 'Delete this review?')}
          description={t('reviews.admin.confirmDeleteDescription', 'This removes the customer comment from the product page.')}
          okText={t('manager.product list.delete', 'Delete')}
          cancelText={t('manager.product list.no', 'No')}
          onConfirm={() => handleDelete(record.reviewId)}
        >
          <Button danger>{t('manager.product list.delete', 'Delete')}</Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <AdminSurface
      eyebrow={t('reviews.admin.eyebrow', 'Reviews')}
      title={t('reviews.admin.title', 'Comment management')}
      subtitle={t('reviews.admin.subtitle', 'Search customer reviews by product, user, rating, or comment text, then remove problematic entries.')}
    >
      <Form form={form} layout="inline" onFinish={handleSearch} style={{ marginBottom: 20, rowGap: 12 }}>
        <Form.Item name="keyword" label={t('reviews.admin.keyword', 'Keyword')}>
          <Input placeholder={t('reviews.admin.keywordPlaceholder', 'Product, user, or comment')} style={{ width: 230 }} />
        </Form.Item>
        <Form.Item name="rating" label={t('reviews.admin.rating', 'Rating')}>
          <Select allowClear placeholder={t('reviews.admin.anyRating', 'Any rating')} options={ratingOptions} style={{ width: 150 }} />
        </Form.Item>
        <Form.Item name="productId" label={t('reviews.admin.productId', 'Product ID')}>
          <InputNumber min={1} style={{ width: 130 }} />
        </Form.Item>
        <Form.Item name="userId" label={t('reviews.admin.userId', 'User ID')}>
          <InputNumber min={1} style={{ width: 130 }} />
        </Form.Item>
        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">{t('manager.product list.search', 'Search')}</Button>
            <Button onClick={handleReset}>{t('manager.order list.reset', 'Reset')}</Button>
          </Space>
        </Form.Item>
      </Form>

      <Table
        loading={loading}
        columns={columns}
        dataSource={reviews}
        rowKey="reviewId"
        scroll={{ x: 1250 }}
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description={t('reviews.admin.empty', 'No reviews match the current filters.')} /> }}
      />
    </AdminSurface>
  );
};

export default CommentManagement;
