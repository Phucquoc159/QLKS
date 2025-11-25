const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');

const Coupon = sequelize.define(
    'Coupon',
    {
        nameCoupon: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true, // thường coupon không trùng nhau
        },

        discount: {
            type: DataTypes.FLOAT,
            allowNull: false,
            validate: {
                min: 0,
            },
        },

        quantity: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 0,
            },
        },

        startDate: {
            type: DataTypes.DATE,
            allowNull: false,
        },

        endDate: {
            type: DataTypes.DATE,
            allowNull: false,
        },

        minPrice: {
            type: DataTypes.FLOAT,
            allowNull: false,
            validate: {
                min: 0,
            },
        },
    },
    {
        tableName: 'coupons',
        timestamps: true,
    },
);

module.exports = Coupon;
