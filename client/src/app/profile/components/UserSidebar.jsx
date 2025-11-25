import { Menu, Avatar, Badge } from 'antd';
import { UserOutlined, ShoppingOutlined, HeartOutlined, LogoutOutlined, CrownOutlined } from '@ant-design/icons';
import { useStore } from '@/app/hooks/useStore';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { usePathname } from 'next/navigation';

function UserSidebar({ activeKey, onSelect, setActiveKey }) {
    const { dataUser } = useStore();
    const router = useRouter();

    const handleLogout = () => {
        // Remove cookie and redirect to login
        Cookies.remove('logged');
        router.push('/login');
    };

    const pathname = usePathname();

    useEffect(() => {
        const path = pathname.split('/')[1];
        switch (path) {
            case 'profile':
                setActiveKey('profile');
                break;
            case 'order':
                setActiveKey('order');
                break;
            case 'watch':
                setActiveKey('watch');
                break;
        }
    }, [pathname]);

    const items = [
        {
            key: 'profile',
            icon: <UserOutlined />,
            label: 'Thông tin cá nhân',
            path: '/profile',
        },
        {
            key: 'order',
            icon: <ShoppingOutlined />,
            label: 'Đơn hàng của tôi',
            path: '/order',
        },
        {
            key: 'watch',
            icon: <HeartOutlined />,
            label: 'Phòng đã theo dõi',
            path: '/watch',
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: 'Đăng xuất',
            danger: true,
            onClick: handleLogout,
        },
    ];

    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-100">
            <div className="bg-gradient-to-r from-[#e45464] to-[#d70018] text-white p-6">
                <div className="flex flex-col items-center">
                    <Badge
                        count={dataUser?.role === 'admin' ? <CrownOutlined style={{ color: '#f5c518' }} /> : 0}
                        offset={[-5, 5]}
                    >
                        <Avatar
                            size={80}
                            src={`${process.env.NEXT_PUBLIC_API_URL}/uploads/avatars/${dataUser?.avatar}`}
                            icon={<UserOutlined />}
                            className="border-4 border-white shadow-lg"
                        />
                    </Badge>
                    <div className="text-center mt-4">
                        <h3 className="font-bold text-lg">{dataUser?.fullName || 'Người dùng'}</h3>
                        <p className="text-gray-100 text-sm mt-1">{dataUser?.email}</p>
                        <div className="mt-2 inline-block bg-white/20 px-3 py-1 rounded-full text-xs font-medium">
                            {dataUser?.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
                        </div>
                    </div>
                </div>
            </div>

            <Menu
                mode="inline"
                selectedKeys={[activeKey]}
                items={items}
                onClick={(e) => {
                    if (e.key === 'logout') {
                        handleLogout();
                    } else {
                        onSelect(e.key);
                        navigate(items.find((item) => item.key === e.key).path);
                    }
                }}
                className="border-0"
                style={{
                    boxShadow: 'none',
                }}
            />
        </div>
    );
}

export default UserSidebar;
