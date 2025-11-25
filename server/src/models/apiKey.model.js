const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');
const User = require('./users.model'); // để tạo FK

const ApiKey = sequelize.define(
    'ApiKey',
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

        publicKey: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        privateKey: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        expireAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: 'apikeys',
        timestamps: true,
    },
);

// Tạo liên kết quan hệ
ApiKey.belongsTo(User, { foreignKey: 'userId' });

module.exports = ApiKey;
