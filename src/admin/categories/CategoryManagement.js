import React, { useEffect, useState } from 'react';
import { Button, Empty, Form, Input, Modal, Popconfirm, Space, Table, message } from 'antd';
import apiClient from '../../api/client';
import AdminSurface from '../../components/ui/AdminSurface';

const CategoryManagement = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const loadCategories = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get('/api/categories');
      setCategories(response.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories().catch((error) => message.error(error.response?.data?.message || 'Categories could not be loaded'));
  }, []);

  const openCreate = () => {
    setEditingCategory(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const openEdit = (record) => {
    setEditingCategory(record);
    form.setFieldsValue({ categoryName: record.categoryName });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editingCategory) {
      await apiClient.put(`/api/categories/${editingCategory.categoryId}`, {
        ...editingCategory,
        categoryName: values.categoryName,
      });
      message.success('Category updated');
    } else {
      await apiClient.post('/api/categories', { categoryName: values.categoryName });
      message.success('Category created');
    }
    setIsModalOpen(false);
    await loadCategories();
  };

  const handleDelete = async (record) => {
    try {
      await apiClient.delete(`/api/categories/${record.categoryId}`);
      message.success('Category deleted');
      await loadCategories();
    } catch (error) {
      message.error(error.response?.data?.message || 'Category could not be deleted because products still use it');
    }
  };

  const columns = [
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
      render: (_, record) => (
        <Space>
          <Button type="primary" onClick={() => openEdit(record)}>Edit</Button>
          <Popconfirm
            title="Delete this category?"
            description="Categories attached to products cannot be deleted."
            onConfirm={() => handleDelete(record)}
          >
            <Button danger>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <AdminSurface
      eyebrow="Catalog"
      title="Category management"
      subtitle="Add, rename, and remove product category entries used by the storefront."
      actions={<Button type="primary" onClick={openCreate}>Add category</Button>}
    >
      <Table
        loading={loading}
        columns={columns}
        dataSource={categories}
        rowKey="categoryId"
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description="No categories have been created yet." /> }}
      />

      <Modal
        title={editingCategory ? 'Edit category' : 'Add category'}
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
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
