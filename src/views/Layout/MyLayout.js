import React, { useState } from 'react';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ReadOutlined,
  UserOutlined,
  ContainerOutlined,
  HomeOutlined,
  SettingOutlined,
  ExclamationCircleFilledLineChartOutlined, // 引入图表图标
  ExclamationCircleFilled
} from '@ant-design/icons';
import { Layout, Menu, Button, Modal } from 'antd';
import { useNavigate, Outlet } from 'react-router-dom';
import './Layout.css'
import {clearUser} from "../../redux/reducers/userSlice";
import {useDispatch} from "react-redux";
import { useTranslation } from 'react-i18next';
const { Header, Sider, Content } = Layout;
export default function MyLayout() {
  const { confirm } = Modal;
  const navigate = useNavigate()
  const dispatch = useDispatch();
  const [current, setCurrent] = useState('home');
  const { t } = useTranslation();
  //顶部菜单项
  const items = [
    {
      label: t('manager.rightTitle1'),
      key: 'home',
      icon: <HomeOutlined />,

    },
    {
      label: t('manager.rightTitle2'),
      key: 'mine',
      icon: <UserOutlined />,
      children: [
        {
          key: "my",
          label: t('manager.rightSubTitle1'),
        },
        {
          key: "changePassword",
          label: t('manager.rightSubTitle2'),
        },
        {
          key: "exit",
          label: t('manager.rightSubTitle3'),
        },
      ],
    },
  ];
  //左侧菜单项
  const items2 = [
    {
      key: '1',
      icon: <ReadOutlined />,
      label: t('manager.sideTitle1'),
      children: [
        {
          key: '1-1',
          label: t('manager.sideTitle1-1')
        },
        {
          key: '1-2',
          label: t('manager.sideTitle1-2')
        },
      ]
    },
    {
      key: '3',
      icon: <ContainerOutlined />,
      label: t('manager.sideTitle2'),
      children: [
        {
          key: '2-1',
          label: t('manager.sideTitle2-1')
        }
      ]
    },
    {
      key: '2',
      icon: <SettingOutlined />,
      label: t('manager.sideTitle3'),
      children: [
        {
          key: '3-1',
          label: t('manager.sideTitle3-1')
        },
        {
          key: '3-2',
          label: t('manager.sideTitle3-2')
        },
        {
          key: '3-3', // 给一个新的 key // 使用图表图标
          label: '销量预测', // 菜单文字 (可以用 t() 实现国际化)
          // 如果需要子菜单，可以加 children，否则直接作为一级菜单
          // 这里作为一级菜单示例
        },
      ]
    },
  ]
  //点击菜单方法
  const onClickMenu = (e) => {
    setCurrent(e.key)
    switch (e.key) {
      //角色管理
      case 'home':
        navigate('/');
        break;
      case '1-1':
        navigate('/layout');
        break;
      case '1-2':
        navigate('/layout/productAdd');
        break;
      case '3-1':
        navigate('/layout/role');
        break;
      case '3-2':
        navigate('/layout/productCheck');
        break;
      case '3-3': // 添加的销量预测菜单 key
        navigate('/layout/sales-prediction'); // 导航到预测图表页面的路由
        break;
      case '2-1':
        navigate('/layout/orderList');
        break;
      //退出系统
      case 'exit':
        confirm({
          title: t('manager.exit.title'),
          icon: <ExclamationCircleFilled />,
          content: t('manager.exit.content'),
          okText: t('manager.exit.okText'),
          cancelText: t('manager.exit.cancelText'),
          onOk() {
            localStorage.removeItem('email');
            localStorage.removeItem('password');
            dispatch(clearUser());
            localStorage.removeItem('userToken');

            navigate('/login');
          },
        });
        break
    }
  }
  //侧边栏折叠状态
  const [collapsed, setCollapsed] = useState(false);

  return (

    <Layout className='layout'>
      <Header className='header'>
        <Button
            type="text"
            className='trigger'
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
        />
        <Menu onClick={onClickMenu} theme="dark" className='menu' selectedKeys={[current]} mode="horizontal" items={items} />
      </Header>


      <Layout>
        <Sider trigger={null} collapsible collapsed={collapsed} theme="light">
          <div className="logo">{collapsed ? t('manager.title1') : t('manager.title')}</div>
          <Menu
              onClick={onClickMenu}
              mode="inline"
              selectedKeys={[current]}
              items={items2}
          />
        </Sider>
        <Content className='content'>
          <Outlet></Outlet>
        </Content>
      </Layout>
    </Layout>
  );
};