const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');

const Otp = sequelize.define(
    'Otp',
    {
        email: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        otp: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    },
    {
        tableName: 'otp',
        timestamps: true, // tạo createdAt, updatedAt
    },
);

module.exports = Otp;
