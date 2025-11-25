const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');
const User = require('./users.model');

const Cart = sequelize.define(
    'Cart',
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

        fullName: {
            type: DataTypes.STRING,
        },

        email: {
            type: DataTypes.STRING,
        },

        phone: {
            type: DataTypes.STRING,
        },

        cccd: {
            type: DataTypes.STRING,
        },

        totalPrice: {
            type: DataTypes.FLOAT,
            allowNull: false,
        },

        nameCoupon: {
            type: DataTypes.STRING,
            allowNull: true,
        },
    },
    {
        tableName: 'carts',
        timestamps: true,
    },
);

module.exports = Cart;
