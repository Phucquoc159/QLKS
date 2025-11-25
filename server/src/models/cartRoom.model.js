const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');
const Cart = require('./cart.model');
const Room = require('./room.model');

const CartRoom = sequelize.define(
    'CartRoom',
    {
        cartId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Cart,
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
        tableName: 'cart_rooms',
        timestamps: false,
    },
);

module.exports = CartRoom;
