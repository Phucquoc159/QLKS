const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');
const User = require('./users.model');

const Payment = sequelize.define(
    'Payment',
    {
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: User,
                key: 'id',
            },
            onDelete: 'CASCADE',
        },
        idPayment: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        fullName: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        email: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        phone: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        cccd: {
            type: DataTypes.STRING,
            allowNull: true,
        },

        totalPrice: {
            type: DataTypes.FLOAT,
            allowNull: false,
        },

        nameCoupon: {
            type: DataTypes.STRING,
            allowNull: true,
        },

        status: {
            type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'completed'),
            defaultValue: 'pending',
        },

        paymentMethod: {
            type: DataTypes.ENUM('cash', 'momo', 'vnpay'),
            defaultValue: 'cash',
        },
    },
    {
        tableName: 'payments',
        timestamps: true,
    },
);

module.exports = Payment;
