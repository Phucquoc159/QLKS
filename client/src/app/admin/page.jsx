'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Layout, theme, ConfigProvider, App } from 'antd';
import Sidebar from './components/Sidebar';

// Dynamic imports với ssr: false để tránh lỗi document is not defined
const DashBroad = dynamic(() => import('./components/DashBroad'), { ssr: false });
const RoomManager = dynamic(() => import('@/app/admin/components/RoomManager'), { ssr: false });
const CouponManagement = dynamic(() => import('./components/CounponManager'), { ssr: false });
const UserManagement = dynamic(() => import('@/app/admin/components/UserManagement'), { ssr: false });
const OrderManager = dynamic(() => import('@/app/admin/components/OrderManager'), { ssr: false });
const ContactManager = dynamic(() => import('@/app/admin/components/ContactManager'), { ssr: false });
const BlogAdmin = dynamic(() => import('./components/BlogAdmin'), { ssr: false });

const { Content } = Layout;
const { useToken } = theme;

function Admin() {
    const [collapsed, setCollapsed] = useState(false);
    const { token } = useToken();

    // Default route is dashboard
    const [activeTab, setActiveTab] = useState('dashboard');

    // Add custom styles to the document

    // Render content based on active tab
    const renderContent = () => {
        switch (activeTab) {
            case 'dashboard':
                return <DashBroad />;
            case 'users':
                return <UserManagement />;
            case 'orders':
                return <OrderManager />;
            case 'coupons':
                return <CouponManagement />;
            case 'contacts':
                return <ContactManager />;
            case 'blog':
                return <BlogAdmin />;
            case 'rooms':
                return <RoomManager />;
            default:
                return <RoomManager />;
        }
    };

    return (
        <ConfigProvider
            theme={{
                cssVar: true,
            }}
            warning={{
                strict: false,
            }}
        >
            <Layout className="min-h-screen">
                <Sidebar collapsed={collapsed} token={token} activeTab={activeTab} setActiveTab={setActiveTab} />

                <Layout style={{ background: '#f5f7fa' }}>
                    {/* <Header collapsed={collapsed} setCollapsed={setCollapsed} token={token} /> */}

                    <Content
                        className="p-6 overflow-y-auto scrollbar-thin"
                        style={{
                            minHeight: 'calc(100vh - 72px)',
                            maxHeight: 'calc(100vh - 72px)',
                            overflow: 'auto',
                        }}
                    >
                        <div className="max-w-screen-2xl mx-auto">{renderContent()}</div>
                    </Content>
                </Layout>
            </Layout>
        </ConfigProvider>
    );
}

export default Admin;
