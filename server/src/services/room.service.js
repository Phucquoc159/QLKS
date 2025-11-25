const Room = require('../models/room.model');
const Payment = require('../models/payment.model');
const PaymentRoom = require('../models/paymentRoom.model');
// const RoomWatch = require('../models/roomWatch.model');

const { BadRequestError } = require('../core/error.response');

class RoomService {
    async uploadImages(images) {
        return images.map((image) => image.filename);
    }

    async createRoom(
        roomName,
        roomNumber,
        roomType,
        pricePerNight,
        maxAdults,
        maxChildren,
        amenities,
        images,
        description,
        status,
        floor,
        discount,
    ) {
        const data = await Room.create({
            roomName,
            roomNumber,
            roomType,
            pricePerNight,
            maxAdults,
            maxChildren,
            amenities,
            images,
            description,
            status,
            floor,
            discount,
        });
        return data;
    }

    async updateRoom(id, data) {
        const room = await Room.findOne({ where: { id } });

        if (!room) {
            throw new BadRequestError('Phòng không tồn tại');
        }
        await room.update(data);
        return room;
    }

    async getRooms() {
        const data = await Room.findAll();
        return data;
    }

    async deleteRoom(id) {
        const room = await Room.findOne({ where: { id } });
        if (!room) {
            throw new BadRequestError('Phòng không tồn tại');
        }
        await room.destroy();
        return room;
    }

    async getRoomById(id) {
        const room = await Room.findOne({ where: { id } });
        const payment = await PaymentRoom.findAll({ where: { roomId: id } });
        if (!room) {
            throw new BadRequestError('Phòng không tồn tại');
        }
        return { room, payment };
    }

    async searchRoom(checkIn, checkOut, adults, children) {
        // Validate input parameters
        if (!checkIn || !checkOut || !adults || !children) {
            throw new BadRequestError('Thiếu thông tin tìm kiếm phòng');
        }

        // Convert string dates to Date objects and validate
        const checkInDate = new Date(checkIn);
        const checkOutDate = new Date(checkOut);

        // Check if dates are valid
        if (isNaN(checkInDate.getTime())) {
            throw new BadRequestError('Ngày check-in không hợp lệ');
        }

        if (isNaN(checkOutDate.getTime())) {
            throw new BadRequestError('Ngày check-out không hợp lệ');
        }

        // Validate dates
        if (checkInDate >= checkOutDate) {
            throw new BadRequestError('Ngày check-out phải sau ngày check-in');
        }

        if (checkInDate < new Date()) {
            throw new BadRequestError('Ngày check-in không thể trong quá khứ');
        }

        // Validate numeric parameters
        const numAdults = parseInt(adults);
        const numChildren = parseInt(children);

        if (isNaN(numAdults) || numAdults <= 0) {
            throw new BadRequestError('Số người lớn phải là số dương');
        }

        if (isNaN(numChildren) || numChildren < 0) {
            throw new BadRequestError('Số trẻ em phải là số không âm');
        }

        // Get all rooms
        const allRooms = await Room.findAll({});

        // Get all payments that might conflict with the requested dates
        const conflictingPayments = await PaymentRoom.findAll({
            status: { $in: ['confirmed', 'completed'] }, // Only check confirmed and completed payments
            where: {
                checkInDate: { $lt: checkOutDate }, // Check-in before our check-out
                checkOutDate: { $gt: checkInDate }, // Check-out after our check-in
            },
        });

        // Extract room IDs that are booked during the requested period
        const bookedRoomIds = new Set();
        conflictingPayments.forEach((payment) => {
            payment.forEach((room) => {
                // Check if this room booking conflicts with our requested dates
                if (room.checkInDate < checkOutDate && room.checkOutDate > checkInDate) {
                    bookedRoomIds.add(room.roomId);
                }
            });
        });

        // Filter rooms based on:
        // 1. Not booked during requested dates
        // 2. Sufficient capacity for adults and children
        const availableRooms = allRooms.filter((room) => {
            // Check if room is not booked
            if (bookedRoomIds.has(room.id)) {
                return false;
            }

            // Check capacity
            if (room.maxAdults < adults) {
                return false;
            }

            if (room.maxChildren < children) {
                return false;
            }

            return true;
        });

        return availableRooms;
    }
}

module.exports = new RoomService();
