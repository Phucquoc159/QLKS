'use client';

import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Select, Upload, message, Space, Card, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';

import { Editor } from '@tinymce/tinymce-react';

import {
    requestCreateRoom,
    requestDeleteRoom,
    requestGetRooms,
    requestUpdateRoom,
    requestUploadImages,
} from '@/app/config/RoomRequest';

const { Option } = Select;

const RoomManager = () => {
    const [dataRooms, setDataRooms] = useState([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingRoom, setEditingRoom] = useState(null);
    const [form] = Form.useForm();
    const [editorContent, setEditorContent] = useState('');

    const fetchRooms = async () => {
        const res = await requestGetRooms();
        setDataRooms(Array.isArray(res.metadata) ? res.metadata : []);
    };

    useEffect(() => {
        fetchRooms();
    }, []);

    const showModal = (room = null) => {
        setEditingRoom(room);
        if (room) {
            // Sử dụng originalPrice nếu có (giá gốc trước khi áp dụng discount)
            // Nếu không có originalPrice thì dùng pricePerNight (giá hiện tại)
            const priceToShow = room.originalPrice || room.pricePerNight;

            form.setFieldsValue({
                ...room,
                pricePerNight: priceToShow, // Luôn set giá gốc vào form
                amenities: room.amenities || [],
                images: (room.images || []).map((img, index) => ({
                    uid: String(index),
                    name: img,
                    status: 'done',
                    url: `${process.env.NEXT_PUBLIC_URL_IMAGE}/uploads/room/${img}`,
                })),
            });

            // Set editorContent nếu có description
            if (room.description) {
                setEditorContent(room.description);
            }
        } else {
            form.resetFields();
            setEditorContent('');
        }

        setIsModalVisible(true);
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        setEditingRoom(null);
        setEditorContent('');
    };

    const handleSubmit = async (values) => {
        let imageUrls = [];

        // values.images bây giờ chính là fileList từ Upload
        if (values.images && values.images.length > 0) {
            const formData = new FormData();

            for (let file of values.images) {
                if (file.originFileObj) {
                    // Ảnh mới upload
                    formData.append('images', file.originFileObj);
                } else if (file.url) {
                    // Ảnh cũ đã có trên server
                    imageUrls.push(file.name);
                }
            }

            // Upload ảnh mới nếu có
            if (formData.has('images')) {
                const res = await requestUploadImages(formData);
                imageUrls = [...imageUrls, ...res.metadata];
            }
        }

        const roomData = {
            ...values,
            images: imageUrls,
            description: editorContent,
        };

        try {
            if (editingRoom) {
                // gọi API cập nhật phòng

                await requestUpdateRoom(editingRoom.id, roomData); // <- cần có API update trong BE
                message.success('Cập nhật phòng thành công');
            } else {
                // thêm phòng mới
                const newRoom = {
                    id: Date.now().toString(),
                    ...roomData,
                };
                await requestCreateRoom(newRoom);
                message.success('Thêm phòng thành công');
            }

            setIsModalVisible(false);
            setEditingRoom(null);
            setEditorContent('');
            fetchRooms();
            form.resetFields();
        } catch (error) {
            console.error(error);
            message.error('Có lỗi xảy ra');
        }
    };

    const handleDelete = (roomId) => {
        Modal.confirm({
            title: 'Xác nhận xoá',
            content: 'Bạn có chắc chắn muốn xoá phòng này?',
            onOk: async () => {
                await requestDeleteRoom(roomId);
                fetchRooms();
                message.success('Xoá phòng thành công');
            },
        });
    };

    const columns = [
        {
            title: 'Ảnh phòng',
            dataIndex: 'images',
            key: 'images',
            render: (images) => (
                <img
                    src={`${process.env.NEXT_PUBLIC_URL_IMAGE}/uploads/room/${images[0]}`}
                    alt="Ảnh phòng"
                    width={100}
                    height={100}
                />
            ),
        },
        {
            title: 'Số phòng',
            dataIndex: 'roomNumber',
            key: 'roomNumber',
        },
        {
            title: 'Loại phòng',
            dataIndex: 'roomType',
            key: 'roomType',
        },
        {
            title: 'Giá/đêm',
            dataIndex: 'pricePerNight',
            key: 'pricePerNight',
            render: (price) => `${price.toLocaleString()} VND`,
        },
        {
            title: 'Tầng',
            dataIndex: 'floor',
            key: 'floor',
        },
        {
            title: 'Sức chứa',
            key: 'capacity',
            render: (_, record) => (
                <span>
                    {record.adults} người lớn, {record.children} trẻ em
                </span>
            ),
        },

        {
            title: 'Hành động',
            key: 'actions',
            render: (_, record) => (
                <Space size="middle">
                    <Button type="primary" icon={<EditOutlined />} onClick={() => showModal(record)}>
                        Sửa
                    </Button>
                    <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)}>
                        Xoá
                    </Button>
                </Space>
            ),
        },
    ];

    const uploadProps = {
        beforeUpload: () => false,
        listType: 'picture',
        multiple: true,
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Quản lý Phòng</h1>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
                    Thêm Phòng Mới
                </Button>
            </div>

            <Card>
                {dataRooms && dataRooms.length > 0 ? (
                    <Table size="large" dataSource={Array.isArray(dataRooms) ? dataRooms : []} columns={columns} />
                ) : (
                    <div>Không có dữ liệu phòng</div>
                )}
            </Card>

            <Modal
                title={editingRoom ? 'Chỉnh sửa Thông tin Phòng' : 'Thêm Phòng Mới'}
                open={isModalVisible}
                onCancel={handleCancel}
                footer={null}
                width={1000}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                    initialValues={{
                        maxAdults: 2,
                        maxChildren: 0,
                        status: 'available',
                        amenities: [],
                    }}
                >
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            label="Tên phòng"
                            name="roomName"
                            rules={[{ required: true, message: 'Vui lòng nhập số phòng' }]}
                        >
                            <Input placeholder="Ví dụ: Phòng Deluxe, Phòng VIP" />
                        </Form.Item>
                        <Form.Item
                            label="Số phòng"
                            name="roomNumber"
                            rules={[{ required: true, message: 'Vui lòng nhập số phòng' }]}
                        >
                            <Input placeholder="Ví dụ: 101, A202" />
                        </Form.Item>

                        <Form.Item
                            label="Loại phòng"
                            name="roomType"
                            rules={[{ required: true, message: 'Vui lòng chọn loại phòng' }]}
                        >
                            <Select placeholder="Chọn loại phòng">
                                <Option value="Standard">Standard</Option>
                                <Option value="Deluxe">Deluxe</Option>
                                <Option value="VIP">VIP</Option>
                            </Select>
                        </Form.Item>

                        <Form.Item
                            label="Giá mỗi đêm (VND)"
                            name="pricePerNight"
                            rules={[{ required: true, message: 'Vui lòng nhập giá phòng' }]}
                        >
                            <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>

                        <Form.Item
                            label="Giảm giá (%)"
                            name="discount"
                            rules={[{ required: true, message: 'Vui lòng nhập % giảm giá' }]}
                        >
                            <InputNumber
                                min={0}
                                className="w-full"
                                placeholder="Nhập giảm giá"
                                max={100}
                                style={{ width: '100%' }}
                            />
                        </Form.Item>

                        <Form.Item label="Tầng" name="floor">
                            <InputNumber min={0} className="w-full" style={{ width: '100%' }} />
                        </Form.Item>

                        <Form.Item label="Số người lớn tối đa" name="maxAdults">
                            <InputNumber min={1} className="w-full" style={{ width: '100%' }} />
                        </Form.Item>

                        <Form.Item label="Số trẻ em tối đa" name="maxChildren">
                            <InputNumber min={0} className="w-full" style={{ width: '100%' }} />
                        </Form.Item>
                    </div>

                    <Form.Item label="Tiện nghi" name="amenities">
                        <Select mode="multiple" placeholder="Chọn tiện nghi">
                            <Option value="WiFi">WiFi</Option>
                            <Option value="TV">TV</Option>
                            <Option value="Mini Bar">Mini Bar</Option>
                            <Option value="Điều hòa">Điều hòa</Option>
                            <Option value="Bồn tắm">Bồn tắm</Option>
                            <Option value="Ban công">Ban công</Option>
                            <Option value="Giường đôi">Giường đôi</Option>
                            <Option value="Giường đơn">Giường đơn</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item
                        label="Hình ảnh"
                        name="images"
                        valuePropName="fileList"
                        getValueFromEvent={(e) => e && e.fileList} // chuyển đổi sự kiện thành fileList
                    >
                        <Upload {...uploadProps}>
                            <Button icon={<UploadOutlined />}>Tải lên hình ảnh</Button>
                        </Upload>
                    </Form.Item>

                    <Form.Item label="Mô tả" name="description">
                        {/* <ReactQuill theme="snow" style={{ height: 300 }} /> */}
                        <Editor
                            apiKey="ynym4wcm9wfhg6x1w7o6zj8rbtskedj12vtqhgf7vape8jpw"
                            init={{
                                height: 200,
                                menubar: false,
                                toolbar:
                                    'undo redo | formatselect | bold italic | alignleft aligncenter alignright | bullist numlist outdent indent | removeformat',
                            }}
                            value={editorContent}
                            onEditorChange={(content) => setEditorContent(content)}
                        />
                    </Form.Item>
                    <div className="mt-15">
                        <Form.Item className="text-right mb-0">
                            <Space>
                                <Button onClick={handleCancel}>Huỷ</Button>
                                <Button type="primary" htmlType="submit">
                                    {editingRoom ? 'Cập nhật' : 'Thêm mới'}
                                </Button>
                            </Space>
                        </Form.Item>
                    </div>
                </Form>
            </Modal>
        </div>
    );
};

export default RoomManager;
