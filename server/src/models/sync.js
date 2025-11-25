const { sequelize } = require('../config/connectDB');

const modelUser = require('./users.model');
const modelApiKey = require('./apiKey.model');
const modelRoom = require('./room.model');
const modelPayment = require('./payment.model');
const modelPaymentRoom = require('./paymentRoom.model');
const modelCart = require('./cart.model');
const modelCartRoom = require('./cartRoom.model');
const modelCoupon = require('./counpon.model');
const modelContact = require('./contact.model');
const modelPreviewRoom = require('./previewRoom.model');
const modelBlog = require('./blog.model');
const modelRoomWatch = require('./roomWatch.model');
const modelMessageChatbot = require('./messageChatbot.model');

// Define associations between Cart and CartRoom
modelCart.hasMany(modelCartRoom, {
    foreignKey: 'cartId',
    as: 'cartRooms',
    onDelete: 'CASCADE',
});
modelCartRoom.belongsTo(modelCart, {
    foreignKey: 'cartId',
    as: 'cart',
});

// Define associations between CartRoom and Room
modelRoom.hasMany(modelCartRoom, {
    foreignKey: 'roomId',
    as: 'cartRooms',
});
modelCartRoom.belongsTo(modelRoom, {
    foreignKey: 'roomId',
    as: 'room',
});

modelPayment.hasMany(modelPaymentRoom, {
    foreignKey: 'paymentId',
    as: 'paymentRooms',
    onDelete: 'CASCADE',
});
modelPaymentRoom.belongsTo(modelPayment, {
    foreignKey: 'paymentId',
    as: 'payment',
});

modelUser.hasMany(modelPayment, {
    foreignKey: 'userId',
    as: 'payments',
});
modelPayment.belongsTo(modelUser, {
    foreignKey: 'userId',
    as: 'user',
});

modelRoom.hasMany(modelPaymentRoom, {
    foreignKey: 'roomId',
    as: 'paymentRooms',
});
modelPaymentRoom.belongsTo(modelRoom, {
    foreignKey: 'roomId',
    as: 'room',
});

modelUser.hasMany(modelPreviewRoom, { foreignKey: 'userId' });
modelRoom.hasMany(modelPreviewRoom, { foreignKey: 'roomId' });

modelPreviewRoom.belongsTo(modelUser, { foreignKey: 'userId' });
modelPreviewRoom.belongsTo(modelRoom, { foreignKey: 'roomId' });

// RoomWatch thuộc về Room
modelRoomWatch.belongsTo(modelRoom, {
    foreignKey: 'roomId',
    as: 'room', // alias này BẮT BUỘC PHẢI MATCH trong include
});

// 1 Room có nhiều lượt xem
modelRoom.hasMany(modelRoomWatch, {
    foreignKey: 'roomId',
    as: 'roomWatches',
});

modelUser.hasMany(modelMessageChatbot, { foreignKey: 'userId' });
modelMessageChatbot.belongsTo(modelUser, { foreignKey: 'userId' });

async function syncDB() {
    try {
        await sequelize.sync({});
        await modelUser.sync({ alter: true }); // alter: true để thêm cột mới vào bảng đã tồn tại
        await modelApiKey.sync();
        await modelRoom.sync();
        await modelPayment.sync({ alter: true }); // alter: true để thêm cột CCCD vào bảng payments
        await modelPaymentRoom.sync({});
        await modelCart.sync({ alter: true }); // alter: true để thêm cột CCCD vào bảng carts
        await modelCartRoom.sync();
        await modelCoupon.sync();
        await modelContact.sync();
        await modelPreviewRoom.sync();
        await modelBlog.sync();
        await modelRoomWatch.sync();
        await modelMessageChatbot.sync();
        console.log('Đồng bộ database thành công!');
    } catch (error) {
        console.error('Đồng bộ database thất bại:', error);
    }
}

module.exports = syncDB;
