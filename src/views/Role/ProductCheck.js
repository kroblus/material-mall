import React, {useState} from 'react';
import {Table, Button, Space} from 'antd';
import getProductData from "../../data/productData";
import { useTranslation } from 'react-i18next';

const ProductCheck = () => {
    const [products, setProducts] = useState(getProductData);
    const { t } = useTranslation();

    const handleAllow = (id) => {
        setProducts(products.filter((product) => product.id !== id));
    };

    const columns = [
        {
            title: t('manager.product check.name'),
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: t('manager.product check.category'),
            dataIndex: 'category',
            key: 'category',
        },
        {
            title: t('manager.product check.description'),
            dataIndex: 'description',
            key: 'description',
        },
        {
            title: t('manager.product check.stock'),
            dataIndex: 'stock',
            key: 'stock',
        },
        {
            title: t('manager.product check.status'),
            key: 'status',
            render: (_, record) => (
                <Space size="middle">
                    <Button ghost type="primary" onClick={() => handleAllow(record.id)}>
                        {t('manager.product check.allow')}
                    </Button>
                    <Button type="default">
                        {t('manager.product check.not allowed')}
                    </Button>
                </Space>
            ),
        },
    ];

    return (
        <>
            <h1 style={{textAlign: 'center'}}>{t('manager.product check.title')}</h1>
            <Table
                columns={columns}
                dataSource={products}
                pagination={{pageSize: 5}}
                bordered
                rowClassName={() => 'editable-row'}
                style={{marginRight: '10px', marginLeft: '10px'}}
            />
        </>

    );
};

export default ProductCheck;
