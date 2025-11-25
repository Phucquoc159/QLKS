const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');

const User = require('./users.model'); // nếu có
const Room = require('./room.model'); // nếu có

const PreviewRoom = sequelize.define(
    'PreviewRoom',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        userId: {
            type: DataTypes.INTEGER, // hoặc UUID nếu User.id là UUID
            allowNull: false,
            references: {
                model: User,
                key: 'id',
            },
            onDelete: 'CASCADE',
        },

        roomId: {
            type: DataTypes.INTEGER, // hoặc UUID
            allowNull: false,
            references: {
                model: Room,
                key: 'id',
            },
            onDelete: 'CASCADE',
        },

        rating: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
    },
    {
        tableName: 'preview_rooms',
        timestamps: true, // tự tạo createdAt + updatedAt, không cần define
    },
);

module.exports = PreviewRoom;
