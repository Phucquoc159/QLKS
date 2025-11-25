const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
    'hotel', // Tên database
    'postgres', // Username PostgreSQL
    'sa123', // Password PostgreSQL
    {
        host: 'localhost',
        dialect: 'postgres',
        logging: false, // Tắt log SQL cho đỡ rối
        pool: {
            max: 5,
            min: 0,
            acquire: 30000,
            idle: 10000,
        },
    },
);

async function connectDB() {
    try {
        await sequelize.authenticate();
        console.log('Kết nối PostgreSQL thành công!');
    } catch (error) {
        console.error('Kết nối thất bại:', error);
    }
}

module.exports = {
    sequelize,
    connectDB,
};
