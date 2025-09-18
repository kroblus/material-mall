import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";
import { Button, Form, Input, InputNumber, Upload, Select, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useForm, Controller } from 'react-hook-form';
import axios from "axios";
import { useTranslation } from 'react-i18next';

export default function ProductAdd() {
    const { TextArea } = Input;
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [imageFile, setImageFile] = useState(null);
    const { t } = useTranslation();

    const schema = yup.object().shape({
        name: yup.string().required('Please enter the product name'),
        price: yup.number().required('Please enter the price').positive('Price must be a positive number'),
        description: yup.string().required('Please enter a description'),
        category: yup.string().required('Please select a category'),
        stock: yup.number().required('Please enter the stock quantity').integer('Stock must be an integer').min(0, 'Stock cannot be negative'),
        image: yup.mixed()
    });

    const { control, handleSubmit, formState: { errors } } = useForm({
        resolver: yupResolver(schema)
    });

    const [fileList, setFileList] = useState([]);

    const handleUpload = async ({ file }) => {
        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await axios.post('https://api.imgur.com/3/image', formData, {
                headers: {
                    Authorization: `Client-ID 21470c479be0a13`,
                    'Content-Type': 'multipart/form-data',
                },
            });

            if (response.data.success) {
                const imageUrl = response.data.data.link;
                message.success('Upload successful');
                // 发送链接到后端
                await axios.post('YOUR_BACKEND_ENDPOINT', { imageUrl });
                message.success('Image URL sent to backend');
            } else {
                message.error('Upload failed');
            }
        } catch (error) {
            console.error('Error uploading image:', error);
            message.error('Upload failed');
        }
    };

    const beforeUpload = (file) => {
        const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png';
        if (!isJpgOrPng) {
            message.error('You can only upload JPG/PNG file!');
        }
        const isLt2M = file.size / 1024 / 1024 < 2;
        if (!isLt2M) {
            message.error('Image must smaller than 2MB!');
        }
        return isJpgOrPng && isLt2M;
    };

    const onFinish = async (values) => {
        try {
            const formData = new FormData();
            formData.append('image', imageFile);
            console.log(formData)
            console.log(imageFile)
            const clientId = '21470c479be0a13';
            const response = await axios.post('https://api.imgur.com/3/image', formData, {
                headers: {
                    'Authorization': `Client-ID ${clientId}`
                }
            });

            const link = response.data.data.link;

            const productData = {
                productName: values.name,
                price: values.price,
                description: values.description,
                category: values.category,
                stock: values.stock,
                productStatus: 'Pending',
                sales: 0,
                productImageUrl: link
            };

            await axios.post('http://localhost:8080/product', productData);

            setProducts([...products, productData]);
            navigate('/layout/product');
        } catch (error) {
            console.error('Error uploading the image', error);
            message.error('Failed to upload product');
        }
    };

    /*const handleImageUpload = info => {
        console.log(info.file.status)
        console.log(info.file.originFileObj)
        if (info.file.status === 'removed') {
            setImageFile(null);
            return;
        }
        if (info.file.status === 'done' || info.file.status === 'uploading') {
            setImageFile(info.file.originFileObj);
        }
    };*/
    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '91vh' }}>
            <div style={{ width: '50%', padding: '2rem', boxShadow: '0 0 10px rgba(0,0,0,0.1)', borderRadius: '10px' }}>
                <h1 style={{ textAlign: 'center' }}>{t('manager.product add.title')}</h1>
                <Form layout="vertical" onFinish={handleSubmit(onFinish)}>
                    <Form.Item label={t('manager.product add.name')} validateStatus={errors.name ? 'error' : ''} help={errors.name?.message}>
                        <Controller name="name" control={control} render={({ field }) => (
                            <Input placeholder={t('manager.product add.enter name')} {...field} />
                        )} />
                    </Form.Item>

                    <Form.Item label={t('manager.product add.price')} validateStatus={errors.price ? 'error' : ''} help={errors.price?.message}>
                        <Controller name="price" control={control} render={({ field }) => (
                            <InputNumber placeholder={t('manager.product add.enter price')} style={{ width: '100%' }} {...field} />
                        )} />
                    </Form.Item>

                    <Form.Item label={t('manager.product add.description')} validateStatus={errors.description ? 'error' : ''} help={errors.description?.message}>
                        <Controller name="description" control={control} render={({ field }) => (
                            <TextArea rows={4} placeholder={t('manager.product add.enter description')} {...field} />
                        )} />
                    </Form.Item>

                    <Form.Item label={t('manager.product add.category')} validateStatus={errors.category ? 'error' : ''} help={errors.category?.message}>
                        <Controller name="category" control={control} render={({ field }) => (
                            <Select placeholder={t('manager.product add.select category')} {...field}>
                                <Select.Option value="electronics">Electronics</Select.Option>
                                <Select.Option value="fashion">Fashion</Select.Option>
                                <Select.Option value="home">Home</Select.Option>
                                <Select.Option value="beauty">Beauty</Select.Option>
                                <Select.Option value="smartphones">Smartphones</Select.Option>
                            </Select>
                        )} />
                    </Form.Item>

                    <Form.Item label={t('manager.product add.stock')} validateStatus={errors.stock ? 'error' : ''} help={errors.stock?.message}>
                        <Controller name="stock" control={control} render={({ field }) => (
                            <InputNumber placeholder={t('manager.product add.enter stock')} style={{ width: '100%' }} {...field} />
                        )} />
                    </Form.Item>

                    <Form.Item label="Image" validateStatus={errors.image ? 'error' : ''} help={errors.image?.message}>
                        <Controller name="image" control={control} render={({ field }) => (
                            <Upload
                                customRequest={handleUpload}
                                listType="picture"
                                fileList={fileList}
                                onChange={({ fileList }) => setFileList(fileList)}
                                beforeUpload={beforeUpload}
                                maxCount={1}
                            >
                                <Button icon={<UploadOutlined />}>{t('manager.product add.upload')}</Button>
                            </Upload>
                        )} />
                    </Form.Item>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" style={{ width: '100%' }}>
                            {t('manager.product add.add')}
                        </Button>
                    </Form.Item>
                </Form>
            </div>
        </div>
    );
}
