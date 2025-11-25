const RoomWatch = require('../models/roomWatch.model');
const Room = require('../models/room.model');

class RoomWatchService {
    async createRoomWatch(userId, roomId) {
        const roomWatch = await RoomWatch.findOne({ where: { userId, roomId } });
        if (roomWatch) {
            return roomWatch;
        }
        const newRoomWatch = await RoomWatch.create({ userId, roomId });
        return newRoomWatch;
    }

    async getRoomWatch(userId) {
        const roomWatch = await RoomWatch.findAll({ where: { userId }, include: [{ model: Room, as: 'room' }] });
        return roomWatch;
    }
}

module.exports = new RoomWatchService();
