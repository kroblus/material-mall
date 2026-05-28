import React, { useState } from 'react';
import { Button, Table, Drawer, Form, Popconfirm } from 'antd';
import RoleAdd from './RoleForm.js'
import AdminSurface from '../../components/ui/AdminSurface';
export default function Role() {
    //编辑状态Id
    let [roleId, setRoleId] = useState(0)
    let [form] = Form.useForm()
    //是否打开抽屉
    const [open, setOpen] = useState(false);
    //关闭抽屉的方法
    const onClose = () => {
        setOpen(false)
    }
    //表单提交方法
    const onFinish = (values) => {
        console.log('Success:', values);
        if (values.roleId === roleId) {
            const updatedData = dataSource.map(item => {
                if (item.roleId === roleId) {
                    return { ...values, key: item.key }
                }
                return item;
            })
            setDataSource(updatedData);
            setRoleId(0);
        } else {
            const newRole = {
                key: String(Date.now()),
                roleId: values.roleId,
                name: values.name,
                roleName: values.roleName
            }
            setDataSource([...dataSource, newRole]);
        }
        form.resetFields(); // 清空表单字段
        setOpen(false)
    };

    //编辑方法
    const handleEdit = (roleId) => {
        const roleToEdit = dataSource.find(item => item.roleId === roleId);
        form.setFieldsValue({
            roleId: roleToEdit.roleId,
            name: roleToEdit.name,
            roleName: roleToEdit.roleName,
        })
        setOpen(true)
    }
    //删除方法
    const handleDelete = (id) => {
        const newData = dataSource.filter(item => item.roleId !== id);
        setDataSource(newData);
    }

    const [dataSource, setDataSource] = useState([
        {
            key: '1',
            roleId: '1',
            name: 'n1',
            roleName: 'manager',
        },
        {
            key: '2',
            roleId: '2',
            name: 'n2',
            roleName: 'user',
        },
    ]);

    const columns = [
        {
            title: 'roleId',
            dataIndex: 'roleId',
            key: 'roleId',
        },
        {
            title: 'name',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'roleName',
            dataIndex: 'roleName',
            key: 'roleName',
        },
        {
            title: "action",
            key: "action",
            render: (record) => (
                <>
                    <Button style={{ borderColor: 'orange', color: 'orange' }} onClick={() => {
                        handleEdit(record.roleId)
                    }}>compiler</Button>
                    <Popconfirm
                        title="Tip"
                        description="Confirm to delete?"
                        onConfirm={() => { handleDelete(record.roleId) }}
                        okText="Sure"
                        cancelText="Cancel"
                    >
                        <Button style={{ marginLeft: '5px' }} danger >remove</Button>
                    </Popconfirm>
                </>


            )
        }

    ];
    return (
        <AdminSurface
            eyebrow="Access"
            title="Role management"
            subtitle="Keep internal permissions legible and easy to adjust."
            actions={<Button type="primary" ghost onClick={() => { setOpen(true) }}>Add role</Button>}
        >
            <Table dataSource={dataSource} columns={columns} />
            <Drawer title="Add role" width={600} onClose={onClose} open={open} setRoleId={setRoleId} setOpen={setOpen} >
                <RoleAdd form={form} onFinish={onFinish} />
            </Drawer>
        </AdminSurface>
    )
}
