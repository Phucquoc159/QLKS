const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');

const Room = sequelize.define(
    'Room',
    {
        roomName: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        roomNumber: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        roomType: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        pricePerNight: {
            type: DataTypes.FLOAT,
            allowNull: false,
        },

        maxAdults: {
            type: DataTypes.INTEGER,
            defaultValue: 2,
        },

        maxChildren: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },

        amenities: {
            // LIST tiện nghi — lưu kiểu JSON cho MySQL/PostgreSQL đều chạy
            type: DataTypes.JSON,
            defaultValue: [],
        },

        images: {
            // URL ảnh — có thể dài → dùng TEXT hoặc JSON
            type: DataTypes.JSON,
            defaultValue: [],
        },

        description: {
            type: DataTypes.TEXT, // vì có thể dài
        },

        discount: {
            type: DataTypes.FLOAT,
            defaultValue: 0,
        },

        floor: {
            type: DataTypes.INTEGER,
        },
    },
    {
        tableName: 'rooms',
        timestamps: true,
    },
);

module.exports = Room;
