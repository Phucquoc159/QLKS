const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');

const modelUser = require('./users.model');

const MessageChatbot = sequelize.define(
    'MessageChatbot',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.INTEGER,
            references: {
                model: modelUser,
                key: 'id',
            },
            onDelete: 'CASCADE',
            allowNull: false,
        },
        sender: {
            type: DataTypes.ENUM('user', 'bot'),
            allowNull: false,
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        timestamp: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: 'message_chatbot',
        timestamps: true, // tự sinh createdAt, updatedAt
    },
);

module.exports = MessageChatbot;
