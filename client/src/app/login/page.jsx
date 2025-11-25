'use client';

import { useState } from 'react';
import { Button, Form, Input, Card, Divider, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import Header from '../components/Header';
// import { Link, useNavigate } from 'next/li';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { requestLogin, requestLoginGoogle } from '../config/UserRequest';
import { toast, ToastContainer } from 'react-toastify';

import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

function LoginUser() {
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const onFinish = async (values) => {
        setLoading(true);

        try {
            await requestLogin(values);
            toast.success('Đăng nhập thành công!');
            setLoading(false);
            setTimeout(() => {
                window.location.reload();
            }, 1000);
            router.push('/');
        } catch (error) {
            toast.error(error.response.data.message);
            setLoading(false);
        }
    };

    const handleSuccess = async (response) => {
        const { credential } = response; // Nhận ID Token từ Google
        try {
            const data = {
                credential,
            };
            const res = await requestLoginGoogle(data);
            toast.success(res.message);
            setTimeout(() => {
                window.location.reload();
            }, 1000);
            router.push('/');
        } catch (error) {
            console.error('Login failed', error);
        }
    };
    return (
        <div className="min-h-screen flex flex-col">
            <ToastContainer />
            <header>
                <Header />
            </header>

            <main className="flex-grow flex items-center justify-center bg-gray-100 py-12">
                <div className="container mx-auto px-4">
                    <div className="flex flex-col lg:flex-row items-stretch max-w-6xl mx-auto">
                        {/* Phần hình ảnh */}
                        <div className="hidden lg:flex lg:w-1/2 h-auto">
                            <div className="relative w-full h-full">
                                <img
                                    src="https://static.ecosite.vn/9588/product/2018/11/01/taucaotocmotchieugiuadaophiphiphuket-1541060640.jpg"
                                    alt="Tour du lịch"
                                    className="rounded-l-xl shadow-lg object-cover w-full h-full"
                                />
                                <div className="absolute inset-0 bg-blue-500 opacity-20 rounded-l-xl"></div>
                                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                                    <h2 className="text-3xl font-bold shadow-text">Chào mừng trở lại</h2>
                                    <p className="text-xl mt-2 shadow-text">
                                        Đăng nhập để tham gia các dịch vụ tuyệt vời
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Phần form đăng nhập */}
                        <div className="w-full lg:w-1/2 bg-white rounded-r-xl shadow-lg">
                            <div className="p-8">
                                <div className="text-center mb-6">
                                    <h1 className="text-2xl font-bold text-gray-800">Chào mừng trở lại</h1>
                                    <p className="text-gray-600">Đăng nhập vào tài khoản của bạn</p>
                                </div>

                                <Form
                                    name="login_form"
                                    className="login-form"
                                    initialValues={{ remember: true }}
                                    onFinish={onFinish}
                                    layout="vertical"
                                    size="large"
                                >
                                    <Form.Item
                                        name="email"
                                        rules={[{ required: true, message: 'Vui lòng nhập email!' }]}
                                    >
                                        <Input
                                            prefix={<UserOutlined className="text-gray-400" />}
                                            placeholder="Email"
                                            className="rounded-md"
                                        />
                                    </Form.Item>

                                    <Form.Item
                                        name="password"
                                        rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
                                    >
                                        <Input.Password
                                            prefix={<LockOutlined className="text-gray-400" />}
                                            placeholder="Mật khẩu"
                                            className="rounded-md"
                                        />
                                    </Form.Item>

                                    <div className="flex justify-between mb-4">
                                        <Link className="text-blue-600 hover:text-blue-800" href="/forgot-password">
                                            Quên mật khẩu?
                                        </Link>
                                    </div>

                                    <Form.Item>
                                        <Button
                                            type="primary"
                                            htmlType="submit"
                                            className="w-full bg-blue-600 hover:bg-blue-700"
                                            loading={loading}
                                        >
                                            Đăng nhập
                                        </Button>
                                    </Form.Item>

                                    <Divider plain>Hoặc</Divider>

                                    <div style={{ marginTop: '20px' }}>
                                        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_CLIENT_ID}>
                                            <GoogleLogin
                                                onSuccess={handleSuccess}
                                                onError={() => console.log('Login Failed')}
                                            />
                                        </GoogleOAuthProvider>
                                    </div>

                                    <div className="text-center pt-4">
                                        <Link href="/register">
                                            <Button className="w-full">Đăng ký</Button>
                                        </Link>
                                    </div>
                                </Form>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* <footer>
                <Footer />
            </footer> */}

            {/* Style cho text trên ảnh */}
            <style jsx>{`
                .shadow-text {
                    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
                }
            `}</style>
        </div>
    );
}

export default LoginUser;
