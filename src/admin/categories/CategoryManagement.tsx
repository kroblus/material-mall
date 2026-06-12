import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Empty, Form, Input, Modal, Popconfirm, Space, Table, message } from 'antd';
import type { TableProps } from 'antd';
import apiClient from '../../api/client';
import { asArray } from '../../api/commerce';
import { getApiErrorMessage } from '../../api/errors';
import AdminSurface from '../../components/ui/AdminSurface';

interface CategoryView {
  categoryId?: number;
  categoryName?: string;
}

interface CategoryFormValues {
  categoryName: string;
}

type CategoryColumns = NonNullable<TableProps<CategoryView>['columns']>;

const CategoryManagement = () => {
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryView | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [form] = Form.useForm<CategoryFormValues>();

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setCategoryError('');
    try {
      const response = await apiClient.get<CategoryView[]>('/api/categories');
      setCategories(asArray<CategoryView>(response.data));
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Categories could not be loaded');
      setCategoryError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const openCreate = useCallback(() => {
    setEditingCategory(null);
    form.resetFields();
    setIsModalOpen(true);
  }, [form]);

  const openEdit = useCallback((record: CategoryView) => {
    setEditingCategory(record);
    form.setFieldsValue({ categoryName: record.categoryName || '' });
    setIsModalOpen(true);
  }, [form]);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setEditingCategory(null);
  }, []);

  const handleSave = useCallback(async () => {
    try {
      const values = await form.validateFields();
      if (editingCategory) {
        if (editingCategory.categoryId === undefined) {
          message.error('Category id is missing');
          return;
        }
        await apiClient.put(`/api/categories/${encodeURIComponent(String(editingCategory.categoryId))}`, {
          ...editingCategory,
          categoryName: values.categoryName,
        });
        message.success('Category updated');
      } else {
        await apiClient.post('/api/categories', { categoryName: values.categoryName });
        message.success('Category created');
      }
      closeModal();
      await loadCategories();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Category could not be saved'));
    }
  }, [closeModal, editingCategory, form, loadCategories]);

  const handleDelete = useCallback(async (record: CategoryView) => {
    if (record.categoryId === undefined) {
      message.error('Category id is missing');
      return;
    }

    try {
      await apiClient.delete(`/api/categories/${encodeURIComponent(String(record.categoryId))}`);
      message.success('Category deleted');
      await loadCategories();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Category could not be deleted because products still use it'));
    }
  }, [loadCategories]);

  const columns = useMemo<CategoryColumns>(() => [
    {
      title: 'ID',
      dataIndex: 'categoryId',
      key: 'categoryId',
      width: 120,
    },
    {
      title: 'Category',
      dataIndex: 'categoryName',
      key: 'categoryName',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 220,
      render: (_: unknown, record: CategoryView) => (
        <Space>
          <Button type="primary" onClick={() => openEdit(record)}>Edit</Button>
          <Popconfirm
            title="Delete this category?"
            description="Categories attached to products cannot be deleted."
            onConfirm={() => handleDelete(record)}
          >
            <Button danger disabled={record.categoryId === undefined}>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ], [handleDelete, openEdit]);

  return (
    <AdminSurface
      eyebrow="Catalog"
      title="Category management"
      subtitle="Add, rename, and remove product category entries used by the storefront."
      actions={<Button type="primary" onClick={openCreate}>Add category</Button>}
    >
      {categoryError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={categoryError}
        />
      )}

      <Table<CategoryView>
        loading={loading}
        columns={columns}
        dataSource={categories}
        rowKey={(record) => String(record.categoryId ?? record.categoryName)}
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description="No categories have been created yet." /> }}
      />

      <Modal
        title={editingCategory ? 'Edit category' : 'Add category'}
        open={isModalOpen}
        onOk={handleSave}
        onCancel={closeModal}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="categoryName" label="Category name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </AdminSurface>
  );
};

export default CategoryManagement;
