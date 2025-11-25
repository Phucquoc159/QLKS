const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');
const Room = require('./room.model');
const Payment = require('./payment.model');

const PaymentRoom = sequelize.define(
    'PaymentRoom',
    {
        paymentId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Payment,
                key: 'id',
            },
            onDelete: 'CASCADE',
        },

        roomId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Room,
                key: 'id',
            },
        },

        checkInDate: {
            type: DataTypes.DATE,
            allowNull: false,
        },

        checkOutDate: {
            type: DataTypes.DATE,
            allowNull: false,
        },

        numberOfAdults: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        numberOfChildren: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        price: {
            type: DataTypes.FLOAT,
            allowNull: false,
        },
    },
    {
        tableName: 'payment_rooms',
        timestamps: false,
    },
);

module.exports = PaymentRoom;
