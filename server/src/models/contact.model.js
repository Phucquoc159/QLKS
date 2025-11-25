const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');
const User = require('./users.model'); // nếu có bảng user

const Contact = sequelize.define(
    'Contact',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        userId: {
            type: DataTypes.INTEGER, // hoặc UUID nếu user.id là uuid
            allowNull: false,
            references: {
                model: User,
                key: 'id',
            },
            onDelete: 'CASCADE',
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

        message: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        status: {
            type: DataTypes.ENUM('pending', 'processing', 'completed'),
            allowNull: false,
            defaultValue: 'pending',
        },

        type: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    },
    {
        tableName: 'contacts',
        timestamps: true,
    },
);

module.exports = Contact;
