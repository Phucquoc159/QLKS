const modelCart = require('../models/cart.model');
const Room = require('../models/room.model');
const modelCoupon = require('../models/counpon.model');
const modelCartRoom = require('../models/cartRoom.model');

const { Op } = require('sequelize');

const { BadRequestError } = require('../core/error.response');

const dayjs = require('dayjs');

class CartService {
    async createCart(userId, roomId, checkInDate, checkOutDate, numberOfAdults, numberOfChildren) {
        const room = await Room.findOne({ where: { id: roomId } });
        if (!room) {
            throw new BadRequestError('Room not found');
        }

        const checkIn = dayjs(checkInDate);
        const checkOut = dayjs(checkOutDate);
        const nightCount = checkOut.diff(checkIn, 'day');

        let price = room.pricePerNight * nightCount;
        if (room.discount > 0) {
            price -= (room.pricePerNight * nightCount * room.discount) / 100;
        }

        // Tìm hoặc tạo giỏ hàng cho user
        let cart = await modelCart.findOne({ where: { userId } });
        if (!cart) {
            cart = await modelCart.create({
                userId,
                totalPrice: 0,
            });
        }

        // Kiểm tra khoảng ngày trùng cho cùng phòng trong cùng giỏ hàng
        const overlappingRoom = await modelCartRoom.findOne({
            where: {
                cartId: cart.id,
                roomId,
                [Op.and]: [
                    { checkInDate: { [Op.lt]: checkOut.toDate() } },
                    { checkOutDate: { [Op.gt]: checkIn.toDate() } },
                ],
            },
        });
        if (overlappingRoom) {
            throw new BadRequestError('Phòng này đã được đặt cho những ngày đã chọn trong giỏ hàng của bạn');
        }

        // Thêm phòng mới vào giỏ hàng
        await modelCartRoom.create({
            cartId: cart.id,
            roomId,
            checkInDate: checkIn.toDate(),
            checkOutDate: checkOut.toDate(),
            numberOfAdults,
            numberOfChildren,
            price,
        });

        // Cập nhật lại tổng tiền của giỏ hàng
        const roomPrices = await modelCartRoom.findAll({
            where: { cartId: cart.id },
            attributes: ['price'],
        });
        const totalPrice = roomPrices.reduce((sum, r) => sum + (r.price || 0), 0);
        cart.totalPrice = totalPrice;
        await cart.save();

        // Trả về giỏ hàng kèm các phòng đã thêm
        const result = await modelCart.findOne({
            where: { id: cart.id },
            include: [
                {
                    model: modelCartRoom,
                    as: 'cartRooms',
                    include: [{ model: Room, as: 'room' }],
                },
            ],
        });

        return result;
    }

    async getCart(userId) {
        // Lấy cart theo user
        const cart = await modelCart.findOne({
            where: { userId },
            include: [
                {
                    model: modelCartRoom,
                    as: 'cartRooms',
                    include: [
                        {
                            model: Room, // lấy dữ liệu phòng luôn
                            as: 'room',
                        },
                    ],
                },
            ],
        });

        if (!cart) {
            return { cart: null, coupon: [] };
        }

        const today = new Date();

        // Lấy coupon hợp lệ tại thời điểm hiện tại
        const coupon = await modelCoupon.findAll({
            where: {
                startDate: { [Op.lte]: today },
                endDate: { [Op.gte]: today },
                minPrice: { [Op.lte]: cart.totalPrice },
                quantity: { [Op.gt]: 0 },
            },
        });

        return {
            cart,
            coupon,
        };
    }

    async updateCart(userId, dataUpdate) {
        // Lấy cart của user
        const cart = await modelCart.findOne({ where: { userId } });
        if (!cart) {
            throw new BadRequestError('Cart not found');
        }

        // Nếu dữ liệu có id -> cập nhật CartRoom tương ứng
        if (dataUpdate?.id) {
            const cartRoomId = dataUpdate.id;
            const cartRoom = await modelCartRoom.findOne({
                where: { id: cartRoomId, cartId: cart.id },
            });

            if (!cartRoom) {
                throw new BadRequestError('Cart room not found');
            }

            const checkIn = dayjs(dataUpdate.checkInDate);
            const checkOut = dayjs(dataUpdate.checkOutDate);
            if (!checkIn.isValid() || !checkOut.isValid() || !checkOut.isAfter(checkIn)) {
                throw new BadRequestError('Ngày check-in/check-out không hợp lệ');
            }

            // kiểm tra trùng ngày với các cartRoom khác của cùng phòng
            const overlappingRoom = await modelCartRoom.findOne({
                where: {
                    cartId: cart.id,
                    roomId: cartRoom.roomId,
                    id: { [Op.ne]: cartRoomId },
                    [Op.and]: [
                        { checkInDate: { [Op.lt]: checkOut.toDate() } },
                        { checkOutDate: { [Op.gt]: checkIn.toDate() } },
                    ],
                },
            });
            if (overlappingRoom) {
                throw new BadRequestError('Khoảng thời gian đã trùng với một lần đặt khác');
            }

            const room = await Room.findOne({ where: { id: cartRoom.roomId } });
            if (!room) {
                throw new BadRequestError('Room not found');
            }

            const nightCount = checkOut.diff(checkIn, 'day');
            if (nightCount <= 0) {
                throw new BadRequestError('Ngày check-in/check-out không hợp lệ');
            }

            let price = room.pricePerNight * nightCount;
            if (room.discount > 0) {
                price -= (room.pricePerNight * nightCount * room.discount) / 100;
            }

            await cartRoom.update({
                checkInDate: checkIn.toDate(),
                checkOutDate: checkOut.toDate(),
                numberOfAdults: dataUpdate.numberOfAdults,
                numberOfChildren: dataUpdate.numberOfChildren,
                price,
            });
        }

        // Chỉ cho phép cập nhật các trường thông tin người nhận và coupon
        const allowed = ['fullName', 'email', 'phone', 'cccd', 'nameCoupon'];
        const updates = {};
        for (const key of allowed) {
            if (Object.prototype.hasOwnProperty.call(dataUpdate, key)) {
                updates[key] = dataUpdate[key];
            }
        }
        cart.set(updates);

        // Tính lại tổng tiền từ các CartRoom
        const roomPrices = await modelCartRoom.findAll({
            where: { cartId: cart.id },
            attributes: ['price'],
        });
        const totalPrice = roomPrices.reduce((sum, r) => sum + (r.price || 0), 0);
        cart.totalPrice = totalPrice;

        await cart.save();

        // Trả về cart kèm phòng
        const result = await modelCart.findOne({
            where: { id: cart.id },
            include: [
                {
                    model: modelCartRoom,
                    as: 'cartRooms',
                    include: [{ model: Room, as: 'room' }],
                },
            ],
        });
        return result;
    }

    async deleteCartRoom(userId, cartId, idCart) {
        const cart = await modelCart.findOne({ where: { userId } });
        if (!cart) {
            throw new BadRequestError('Cart not found');
        }

        const cartRoom = await modelCartRoom.findOne({ where: { id: idCart, cartId } });
        if (!cartRoom) {
            throw new BadRequestError('Cart room not found');
        }

        await cartRoom.destroy();
        return cartRoom;
    }
}

module.exports = new CartService();
