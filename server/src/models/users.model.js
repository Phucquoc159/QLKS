const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB'); // file kết nối DB

const User = sequelize.define(
    'User',
    {
        fullName: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true, // tương đương email không trùng
        },

        password: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        isAdmin: {
            type: DataTypes.STRING,
            defaultValue: 'user',
        },

        address: {
            type: DataTypes.STRING,
            defaultValue: '',
        },

        phone: {
            type: DataTypes.STRING,
            defaultValue: '',
        },

        birthDay: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },

        typeLogin: {
            type: DataTypes.ENUM('email', 'google'),
            defaultValue: 'email',
        },

        avatar: {
            type: DataTypes.STRING,
            defaultValue: '',
        },

        cccd: {
            type: DataTypes.STRING,
            defaultValue: '',
        },
    },
    {
        tableName: 'users',
        timestamps: true, // tạo createdAt & updatedAt
    },
);

module.exports = User;
