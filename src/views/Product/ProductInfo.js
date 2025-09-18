import React, {useEffect, useState} from 'react';
import { Button, Form, Input, Tag, Modal, Space, Popconfirm } from 'antd';
import { Table } from 'antd';
import getProductData from "../../data/productData";
import {useDispatch, useSelector} from "react-redux";
import {fetchProductsRequest} from "../../redux/actions/productActions";
import { useTranslation } from 'react-i18next';

export default function ProductInfo() {
    const dispatch = useDispatch();
    /*const dataSource = useSelector(state => state.products.products);
    useEffect(() => {
        dispatch(fetchProductsRequest());
    }, [dispatch]);*/
    const { t } = useTranslation();

    const dataSource = getProductData()
    
    const [form] = Form.useForm();
    const [data, setData] = useState(dataSource);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [editForm] = Form.useForm();

    const handleEdit = (record) => {
        setEditingRecord(record);
        editForm.setFieldsValue({
            name: record.name,
            category: record.category,
            description: record.description,
            stock: record.stock,
            status: record.status
        });
        setIsModalVisible(true);
    };

    const handleDelete = (id) => {
        const newData = data.filter(item => item.id !== id);
        setData(newData);
    };

    const handleModalOk = () => {
        editForm.validateFields().then(values => {
            const newData = [...data];
            const index = newData.findIndex(item => item.key === editingRecord.key);
            
            if (index > -1) {
                const item = newData[index];
                newData.splice(index, 1, {
                    ...item,
                    ...values
                });
                setData(newData);
                setIsModalVisible(false);
            }
        });
    };

    const handleModalCancel = () => {
        setIsModalVisible(false);
    };

    const columns = [
        {
            title: t('manager.product list.name'),
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: t('manager.product list.category'),
            dataIndex: 'category',
            key: 'category',
        },
        {
            title: t('manager.product list.description'),
            dataIndex: 'description',
            key: 'description',
        },
        {
            title: t('manager.product list.stock'),
            dataIndex: 'stock',
            key: 'stock',
        },
        {
            title: t('manager.product list.status'),
            dataIndex: 'status',
            key: 'status',
            render: (status) => (
                <Tag color={status === true ? 'green' : 'red'}>
                    {status === true ? t('manager.product list.audited') : t('manager.product list.not reviewed')}
                </Tag>
            )
        },
        {
            title: t('manager.product list.actions'),
            key: 'actions',
            render: (_, record) => (
                <Space size="middle">
                    <Button type="primary" onClick={() => handleEdit(record)}>
                        {t('manager.product list.edit')}
                    </Button>
                    {console.log(record)}
                    <Popconfirm 
                        title={t('manager.product list.confirm delete')}
                        onConfirm={() => handleDelete(record.id)}
                        okText={t('manager.product list.yes')}
                        cancelText={t('manager.product list.no')}
                    >
                        <Button type="primary" danger>
                            {t('manager.product list.delete')}
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        }
    ];

    const handleFinish = (values) => {
        const { name } = values;
        const filteredData = dataSource.filter(item =>
            (name ? item.name.includes(name) : true)
        );
        setData(filteredData);
    };

    const handleChange = (e) => {
        const { value } = e.target;
        value === '' && setData(dataSource);
    };

    return (
        <>
            <Form
                name="search"
                layout="inline"
                form={form}
                onFinish={handleFinish}
                initialValues={{
                    name: ''
                }}
            >
                <Form.Item style={{ margin: '20px 0 20px 20px' }}
                           name="name"
                           label={t('manager.product list.name')}
                >
                    <Input
                        placeholder={t('manager.product list.enter')}
                        onChange={(e) => handleChange(e)}
                    />
                </Form.Item>
                <Form.Item style={{ margin: '20px 0 20px 10px' }}>
                    <Button type="primary" htmlType="submit">
                        {t('manager.product list.search')}
                    </Button>
                    <Button onClick={() => {
                        form.resetFields();
                        setData(dataSource);
                    }} style={{ marginLeft: '10px' }}>
                        {t('manager.product list.remove')}
                    </Button>
                </Form.Item>
            </Form>
            <Table 
                style={{ marginRight: '10px', marginLeft: '10px' }} 
                dataSource={data} 
                columns={columns} 
                scroll={{ x: 1000 }} 
            />

            <Modal
                title={t('manager.product list.edit product')}
                open={isModalVisible}
                onOk={handleModalOk}
                onCancel={handleModalCancel}
            >
                <Form
                    form={editForm}
                    layout="vertical"
                    name="edit_product_form"
                >
                    <Form.Item
                        name="name"
                        label={t('manager.product list.name')}
                        rules={[{ required: true, message: t('manager.product list.name required') }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="category"
                        label={t('manager.product list.category')}
                        rules={[{ required: true, message: t('manager.product list.category required') }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="description"
                        label={t('manager.product list.description')}
                    >
                        <Input.TextArea rows={4} />
                    </Form.Item>
                    <Form.Item
                        name="stock"
                        label={t('manager.product list.stock')}
                        rules={[{ required: true, message: t('manager.product list.stock required') }]}
                    >
                        <Input type="number" />
                    </Form.Item>
                    <Form.Item
                        name="status"
                        label={t('manager.product list.status')}
                        valuePropName="checked"
                    >
                        <Input type="checkbox" checked={editingRecord?.status} />
                    </Form.Item>
                </Form>
            </Modal>
        </>
    )
}
