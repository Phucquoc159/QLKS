const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/connectDB');

const Blog = sequelize.define(
    'Blog',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        title: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        content: {
            type: DataTypes.TEXT, // content dài → dùng TEXT
            allowNull: false,
        },

        image: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    },
    {
        tableName: 'blogs',
        timestamps: true, // Sequelize tự tạo createdAt + updatedAt
    },
);

module.exports = Blog;
