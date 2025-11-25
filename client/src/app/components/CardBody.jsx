'use client';

import React from 'react';
import { Card, Tag, Divider, Badge } from 'antd';
import {
    UserOutlined,
    UserAddOutlined,
    WifiOutlined,
    VideoCameraOutlined,
    CoffeeOutlined,
    EnvironmentOutlined,
} from '@ant-design/icons';
import Link from 'next/link';

const RoomCardBody = ({ room }) => {
    // Sample room data for demo

    const roomData = room;

    // Amenity icon mapping
    const getAmenityIcon = (amenity) => {
        const icons = {
            WiFi: <WifiOutlined />,
            TV: <VideoCameraOutlined />,
            'Mini Bar': <CoffeeOutlined />,
        };
        return icons[amenity] || null;
    };

    // Format price
    const formatPrice = (price) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(price);
    };

    return (
        <Card
            className="w-full max-w-sm mx-auto shadow-lg hover:shadow-xl transition-shadow duration-300"
            cover={
                <div className="relative h-48 overflow-hidden">
                    <Link href={`/detail-room/${roomData.id}`}>
                        <img
                            alt={`Room ${roomData.roomNumber}`}
                            src={
                                `${process.env.NEXT_PUBLIC_URL_IMAGE}/uploads/room/${roomData.images?.[0]}` ||
                                'https://via.placeholder.com/400x300'
                            }
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                    </Link>

                    {/* Discount Badge */}
                    {roomData.discount && roomData.discount > 0 && (
                        <div className="absolute top-2 left-2 z-10">
                            <span className="px-3 py-1 bg-red-500 text-white rounded-full text-sm font-bold shadow-lg">
                                -{roomData.discount}%
                            </span>
                        </div>
                    )}

                    <div className="absolute top-2 right-2">
                        <Tag color="blue" className="border-0 bg-blue-500 text-white">
                            <EnvironmentOutlined className="mr-1" />
                            Tầng {roomData.floor}
                        </Tag>
                    </div>
                </div>
            }
        >
            <div className="space-y-3">
                {/* Room Header */}
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800">Phòng {roomData.roomName}</h3>
                        <p className="text-sm text-gray-500">{roomData.roomType}</p>
                    </div>
                    <div className="text-right">
                        {roomData.discount && roomData.discount > 0 ? (
                            <div>
                                <p className="text-sm text-gray-400 line-through">
                                    {formatPrice(roomData.pricePerNight)}
                                </p>
                                <p className="text-lg font-bold text-red-600">
                                    {formatPrice(roomData.pricePerNight * (1 - roomData.discount / 100))}
                                </p>
                                <p className="text-xs text-gray-500">/ đêm</p>
                            </div>
                        ) : (
                            <>
                                <p className="text-lg font-bold text-blue-600">{formatPrice(roomData.pricePerNight)}</p>
                                <p className="text-xs text-gray-500">/ đêm</p>
                            </>
                        )}
                    </div>
                </div>

                {/* Capacity */}
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                        <UserOutlined className="text-gray-600" />
                        <span className="text-sm text-gray-600">{roomData.maxAdults} người lớn</span>
                    </div>
                    {roomData.maxChildren > 0 && (
                        <div className="flex items-center gap-1">
                            <UserAddOutlined className="text-gray-600" />
                            <span className="text-sm text-gray-600">{roomData.maxChildren} trẻ em</span>
                        </div>
                    )}
                </div>

                <Divider className="my-2" />

                {/* Description */}
                <p
                    className="text-sm text-gray-600 line-clamp-2"
                    dangerouslySetInnerHTML={{ __html: roomData.description }}
                />
                {/* Amenities */}
                {roomData.amenities && roomData.amenities.length > 0 && (
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-700">Tiện nghi:</p>
                        <div className="flex flex-wrap gap-1">
                            {roomData.amenities.map((amenity, index) => (
                                <Tag key={index} className="text-xs" icon={getAmenityIcon(amenity)}>
                                    {amenity}
                                </Tag>
                            ))}
                            {roomData.amenities.length > 10 && (
                                <Tag className="text-xs">+{roomData.amenities.length - 1} khác</Tag>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </Card>
    );
};

export default RoomCardBody;
