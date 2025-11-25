const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');

const User = require('./users.model');
const Room = require('./room.model');

const RoomWatch = sequelize.define(
    'RoomWatch',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: User, key: 'id' },
            onDelete: 'CASCADE',
        },

        roomId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: Room, key: 'id' },
            onDelete: 'CASCADE',
        },
    },
    {
        tableName: 'room_watch',
        timestamps: true,
    },
);

module.exports = RoomWatch;
