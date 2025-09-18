// AddRole.js
import React from 'react';
import { Form, Input, Button } from 'antd';

export default function AddRole({setOpen, form, onFinish }) {

   
    return (
        <Form
            name="basic"
            form={form}
            labelCol={{
                span: 4,
            }}
            wrapperCol={{
                span: 18,
            }}
            style={{
                maxWidth: 600,
            }}
            initialValues={{
                remember: true,
            }}
            onFinish={onFinish}
            autoComplete="off"

        >
            <Form.Item
                label="name"
                name="name"
                rules={[
                    {
                        required: true,
                        message: 'Please type in your name!',
                    },
                ]}
            >
                <Input />
            </Form.Item>
            <Form.Item
                label="roleName"
                name="roleName"
                rules={[
                    {
                        required: true,
                        message: 'Please enter a role name!',
                    },
                ]}
            >
                <Input />
            </Form.Item>

            <Form.Item
                wrapperCol={{
                    offset: 4,
                    span: 16,
                }}
            >
                <Button type="primary" htmlType="submit">
                    Addition
                </Button>
                <Button onClick={() => {
                    form.resetFields()
                }} style={{ marginLeft: '10px' }}>
                    Cancel
                </Button>
            </Form.Item>
        </Form>
    )
}