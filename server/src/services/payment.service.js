const modelCart = require('../models/cart.model');
const modelCartRoom = require('../models/cartRoom.model');
const modelPayment = require('../models/payment.model');
const modelPaymentRoom = require('../models/paymentRoom.model');
const modelCoupon = require('../models/counpon.model');
const modelRoom = require('../models/room.model');
const modelUser = require('../models/users.model');
const { sequelize } = require('../config/connectDB');
const { Op } = require('sequelize');
const SendMailBookingConfirmation = require('../utils/sendMailBookingConfirmation');

const { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } = require('vnpay');

const { OK } = require('../core/success.response');

const crypto = require('crypto');
const https = require('https');
const moment = require('moment');

function generatePayID() {
    // Tạo ID thanh toán bao gồm cả giây để tránh trùng lặp
    const now = new Date();
    const timestamp = now.getTime();
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const milliseconds = now.getMilliseconds().toString().padStart(3, '0');
    return `${timestamp}${seconds}${milliseconds}`;
}

const { BadRequestError } = require('../core/error.response');

async function calculateTotalPrice(cart, nameCoupon) {
    if (nameCoupon) {
        const coupon = await modelCoupon.findOne({ where: { nameCoupon } });

        if (!coupon) {
            throw new BadRequestError('Mã giảm giá không hợp lệ');
        }

        // Kiểm tra số lượng coupon còn lại
        if (coupon.quantity <= 0) {
            throw new BadRequestError('Mã giảm giá đã hết lượt sử dụng');
        }

        const now = new Date();
        if (coupon.startDate > now || coupon.endDate < now) {
            throw new BadRequestError('Mã giảm giá đã hết hạn');
        }

        if (cart.totalPrice < coupon.minPrice) {
            throw new BadRequestError(`Đơn hàng phải tối thiểu ${coupon.minPrice} để áp dụng mã`);
        }

        const discount = Number(coupon.discount);
        const total = Number(cart.totalPrice);

        return Math.round(total - (total * discount) / 100);
    }
    return Number(cart.totalPrice);
}

// Hàm helper giảm số lượng coupon
async function decreaseCouponQuantity(nameCoupon, transaction) {
    if (!nameCoupon || !transaction) return;

    // Sử dụng lock để tránh race condition (SELECT FOR UPDATE)
    const coupon = await modelCoupon.findOne({
        where: { nameCoupon },
        transaction,
        lock: true, // Lock row để tránh concurrent updates
    });

    if (!coupon) {
        throw new BadRequestError('Mã giảm giá không tồn tại');
    }

    if (coupon.quantity <= 0) {
        throw new BadRequestError('Mã giảm giá đã hết lượt sử dụng');
    }

    // Giảm số lượng coupon
    coupon.quantity -= 1;
    await coupon.save({ transaction });
}

class PaymentService {
    async createPayment(paymentMethod, userId) {
        const cart = await modelCart.findOne({
            where: { userId },
            include: [
                {
                    model: modelCartRoom,
                    as: 'cartRooms',
                },
            ],
        });
        if (!cart) {
            throw new BadRequestError('Không tìm thấy giỏ hàng');
        }
        if (!cart.cartRooms || cart.cartRooms.length === 0) {
            throw new BadRequestError('Giỏ hàng trống');
        }
        if (paymentMethod === 'cash') {
            // Sử dụng transaction để đảm bảo tính toàn vẹn dữ liệu
            const transaction = await sequelize.transaction();
            try {
                // Tạo payment
                const payment = await modelPayment.create(
                    {
                        userId,
                        idPayment: generatePayID(),
                        fullName: cart.fullName,
                        email: cart.email,
                        phone: cart.phone,
                        cccd: cart.cccd || '',
                        totalPrice: await calculateTotalPrice(cart, cart.nameCoupon),
                        nameCoupon: cart.nameCoupon,
                        paymentMethod: 'cash',
                        status: 'pending',
                    },
                    { transaction },
                );

                // Tạo các PaymentRoom từ CartRoom
                for (const cartRoom of cart.cartRooms) {
                    await modelPaymentRoom.create(
                        {
                            paymentId: payment.id,
                            roomId: cartRoom.roomId,
                            checkInDate: cartRoom.checkInDate,
                            checkOutDate: cartRoom.checkOutDate,
                            numberOfAdults: cartRoom.numberOfAdults,
                            numberOfChildren: cartRoom.numberOfChildren,
                            price: cartRoom.price,
                        },
                        { transaction },
                    );
                }

                // Xóa CartRoom và Cart
                await modelCartRoom.destroy({ where: { cartId: cart.id }, transaction });
                await modelCart.destroy({ where: { id: cart.id }, transaction });

                // Giảm số lượng mã giảm giá nếu có sử dụng
                if (cart.nameCoupon) {
                    await decreaseCouponQuantity(cart.nameCoupon, transaction);
                }

                // Commit transaction
                await transaction.commit();

                // Gửi email xác nhận đặt phòng (không chặn luồng chính)
                try {
                    const paymentWithRooms = await modelPayment.findByPk(payment.id, {
                        include: [
                            {
                                model: modelPaymentRoom,
                                as: 'paymentRooms',
                                include: [
                                    {
                                        model: modelRoom,
                                        as: 'room',
                                    },
                                ],
                            },
                        ],
                    });
                    await SendMailBookingConfirmation(paymentWithRooms, paymentWithRooms.paymentRooms);
                } catch (emailError) {
                    console.error('Error sending booking confirmation email:', emailError);
                    // Không throw error để không ảnh hưởng đến luồng thanh toán
                }

                return payment;
            } catch (error) {
                // Rollback transaction nếu có lỗi
                await transaction.rollback();
                throw error;
            }
        } else if (paymentMethod === 'momo') {
            return new Promise(async (resolve, reject) => {
                const accessKey = 'F8BBA842ECF85';
                const secretKey = 'K951B6PE1waDMi640xX08PD3vg6EkVlz';
                const partnerCode = 'MOMO';
                const orderId = partnerCode + new Date().getTime();
                const requestId = orderId;
                const orderInfo = `Thanh toan don hang ${cart.userId}`;
                const redirectUrl = 'http://localhost:3001/api/payment/momo';
                const ipnUrl = 'http://localhost:3001/api/payment/momo';
                const requestType = 'payWithMethod';
                const amount = await calculateTotalPrice(cart, cart.nameCoupon);
                const extraData = '';

                const rawSignature =
                    'accessKey=' +
                    accessKey +
                    '&amount=' +
                    amount +
                    '&extraData=' +
                    extraData +
                    '&ipnUrl=' +
                    ipnUrl +
                    '&orderId=' +
                    orderId +
                    '&orderInfo=' +
                    orderInfo +
                    '&partnerCode=' +
                    partnerCode +
                    '&redirectUrl=' +
                    redirectUrl +
                    '&requestId=' +
                    requestId +
                    '&requestType=' +
                    requestType;

                const signature = crypto.createHmac('sha256', secretKey).update(rawSignature).digest('hex');

                const requestBody = JSON.stringify({
                    partnerCode,
                    partnerName: 'Test',
                    storeId: 'MomoTestStore',
                    requestId,
                    amount,
                    orderId,
                    orderInfo,
                    redirectUrl,
                    ipnUrl,
                    lang: 'vi',
                    requestType,
                    autoCapture: true,
                    extraData,
                    orderGroupId: '',
                    signature,
                });

                const options = {
                    hostname: 'test-payment.momo.vn',
                    port: 443,
                    path: '/v2/gateway/api/create',
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(requestBody),
                    },
                };

                const req = https.request(options, (res) => {
                    let data = '';
                    res.on('data', (chunk) => {
                        data += chunk;
                    });
                    res.on('end', () => {
                        try {
                            resolve(JSON.parse(data));
                        } catch (err) {
                            reject(err);
                        }
                    });
                });

                req.on('error', (e) => reject(e));
                req.write(requestBody);
                req.end();
            });
        } else if (paymentMethod === 'vnpay') {
            const vnpay = new VNPay({
                tmnCode: 'DH2F13SW',
                secureSecret: '7VJPG70RGPOWFO47VSBT29WPDYND0EJG',
                vnpayHost: 'https://sandbox.vnpayment.vn',
                testMode: true, // tùy chọn
                hashAlgorithm: 'SHA512', // tùy chọn
                loggerFn: ignoreLogger, // tùy chọn
            });
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const vnpayResponse = await vnpay.buildPaymentUrl({
                vnp_Amount: await calculateTotalPrice(cart, cart.nameCoupon), //
                vnp_IpAddr: '127.0.0.1', //
                vnp_TxnRef: `${cart.userId} + ${generatePayID()}`, // Sử dụng paymentId thay vì singlePaymentId
                vnp_OrderInfo: `Thanh toan don hang ${cart.userId}`,
                vnp_OrderType: ProductCode.Other,
                vnp_ReturnUrl: `http://localhost:3001/api/payment/vnpay`, //
                vnp_Locale: VnpLocale.VN, // 'vn' hoặc 'en'
                vnp_CreateDate: dateFormat(new Date()), // tùy chọn, mặc định là hiện tại
                vnp_ExpireDate: dateFormat(tomorrow), // tùy chọn
            });

            return vnpayResponse;
        }
    }

    async momoCallback(userId, resultCode) {
        // resultCode = 0: Thanh toán thành công
        // resultCode khác 0: Thanh toán thất bại
        if (resultCode !== '0' && resultCode !== 0) {
            throw new BadRequestError('Thanh toán thất bại');
        }

        const cart = await modelCart.findOne({
            where: { userId },
            include: [
                {
                    model: modelCartRoom,
                    as: 'cartRooms',
                },
            ],
        });
        if (!cart) {
            throw new BadRequestError('Không tìm thấy giỏ hàng');
        }

        const transaction = await sequelize.transaction();
        try {
            // Tạo payment
            const payment = await modelPayment.create(
                {
                    userId,
                    idPayment: generatePayID(),
                    fullName: cart.dataValues.fullName,
                    email: cart.dataValues.email,
                    phone: cart.dataValues.phone,
                    cccd: cart.dataValues.cccd || '',
                    totalPrice: await calculateTotalPrice(cart, cart.dataValues.nameCoupon),
                    nameCoupon: cart.dataValues.nameCoupon,
                    paymentMethod: 'momo',
                    status: resultCode === '0' || resultCode === 0 ? 'confirmed' : 'pending',
                },
                { transaction },
            );

            // Tạo các PaymentRoom từ CartRoom
            for (const cartRoom of cart.cartRooms) {
                await modelPaymentRoom.create(
                    {
                        paymentId: payment.id,
                        roomId: cartRoom.roomId,
                        checkInDate: cartRoom.checkInDate,
                        checkOutDate: cartRoom.checkOutDate,
                        numberOfAdults: cartRoom.numberOfAdults,
                        numberOfChildren: cartRoom.numberOfChildren,
                        price: cartRoom.price,
                    },
                    { transaction },
                );
            }

            // Xóa CartRoom và Cart
            await modelCartRoom.destroy({ where: { cartId: cart.id }, transaction });
            await modelCart.destroy({ where: { id: cart.id }, transaction });

            // Chỉ giảm số lượng mã giảm giá khi thanh toán thành công
            if ((resultCode === '0' || resultCode === 0) && cart.dataValues.nameCoupon) {
                await decreaseCouponQuantity(cart.dataValues.nameCoupon, transaction);
            }

            // Commit transaction
            await transaction.commit();

            // Gửi email xác nhận đặt phòng (chỉ khi thanh toán thành công)
            if (resultCode === '0' || resultCode === 0) {
                try {
                    const paymentWithRooms = await modelPayment.findByPk(payment.id, {
                        include: [
                            {
                                model: modelPaymentRoom,
                                as: 'paymentRooms',
                                include: [
                                    {
                                        model: modelRoom,
                                        as: 'room',
                                    },
                                ],
                            },
                        ],
                    });
                    await SendMailBookingConfirmation(paymentWithRooms, paymentWithRooms.paymentRooms);
                } catch (emailError) {
                    console.error('Error sending booking confirmation email:', emailError);
                    // Không throw error để không ảnh hưởng đến luồng thanh toán
                }
            }

            return payment;
        } catch (error) {
            // Rollback transaction nếu có lỗi
            await transaction.rollback();
            throw error;
        }
    }

    async getPaymentById(id) {
        const payment = await modelPayment.findByPk(id, {
            include: [
                {
                    model: modelPaymentRoom,
                    as: 'paymentRooms',
                    include: [
                        {
                            model: modelRoom,
                            as: 'room',
                        },
                    ],
                },
            ],
        });
        return payment;
    }

    async vnpayCallback(vnp_ResponseCode, vnp_OrderInfo) {
        // vnp_ResponseCode = '00': Thanh toán thành công
        // vnp_ResponseCode khác '00': Thanh toán thất bại
        if (vnp_ResponseCode !== '00') {
            throw new BadRequestError('Thanh toán thất bại');
        }

        const id = vnp_OrderInfo.split(' ')[4];

        const cart = await modelCart.findOne({
            where: { userId: id },
            include: [
                {
                    model: modelCartRoom,
                    as: 'cartRooms',
                },
            ],
        });
        if (!cart) {
            throw new BadRequestError('Không tìm thấy giỏ hàng');
        }

        const transaction = await sequelize.transaction();
        try {
            // Tạo payment
            const payment = await modelPayment.create(
                {
                    userId: id,
                    idPayment: generatePayID(),
                    fullName: cart.dataValues.fullName,
                    email: cart.dataValues.email,
                    phone: cart.dataValues.phone,
                    cccd: cart.dataValues.cccd || '',
                    totalPrice: await calculateTotalPrice(cart, cart.dataValues.nameCoupon),
                    nameCoupon: cart.dataValues.nameCoupon,
                    paymentMethod: 'vnpay',
                    status: vnp_ResponseCode === '00' ? 'confirmed' : 'pending',
                },
                { transaction },
            );

            // Tạo các PaymentRoom từ CartRoom
            for (const cartRoom of cart.cartRooms) {
                await modelPaymentRoom.create(
                    {
                        paymentId: payment.id,
                        roomId: cartRoom.roomId,
                        checkInDate: cartRoom.checkInDate,
                        checkOutDate: cartRoom.checkOutDate,
                        numberOfAdults: cartRoom.numberOfAdults,
                        numberOfChildren: cartRoom.numberOfChildren,
                        price: cartRoom.price,
                    },
                    { transaction },
                );
            }

            // Xóa CartRoom và Cart
            await modelCartRoom.destroy({ where: { cartId: cart.id }, transaction });
            await modelCart.destroy({ where: { id: cart.id }, transaction });

            // Chỉ giảm số lượng mã giảm giá khi thanh toán thành công
            if (vnp_ResponseCode === '00' && cart.dataValues.nameCoupon) {
                await decreaseCouponQuantity(cart.dataValues.nameCoupon, transaction);
            }

            // Commit transaction
            await transaction.commit();

            // Gửi email xác nhận đặt phòng (chỉ khi thanh toán thành công)
            if (vnp_ResponseCode === '00') {
                try {
                    const paymentWithRooms = await modelPayment.findByPk(payment.id, {
                        include: [
                            {
                                model: modelPaymentRoom,
                                as: 'paymentRooms',
                                include: [
                                    {
                                        model: modelRoom,
                                        as: 'room',
                                    },
                                ],
                            },
                        ],
                    });
                    await SendMailBookingConfirmation(paymentWithRooms, paymentWithRooms.paymentRooms);
                } catch (emailError) {
                    console.error('Error sending booking confirmation email:', emailError);
                    // Không throw error để không ảnh hưởng đến luồng thanh toán
                }
            }

            return payment;
        } catch (error) {
            // Rollback transaction nếu có lỗi
            await transaction.rollback();
            throw error;
        }
    }
    async getAllPayment() {
        const payments = await modelPayment.findAll({
            include: [
                {
                    model: modelPaymentRoom,
                    as: 'paymentRooms',
                    include: [
                        {
                            model: modelRoom,
                            as: 'room',
                        },
                    ],
                },
            ],
        });

        return payments;
    }

    async updatePaymentStatus(id, status) {
        const payment = await modelPayment.findByPk(id);
        if (!payment) {
            throw new BadRequestError('Không tìm thấy thanh toán');
        }
        payment.status = status;
        await payment.save();
        return payment;
    }

    async getPaymentsUser(userId) {
        const payments = await modelPayment.findAll({
            where: { userId },
            include: [
                {
                    model: modelPaymentRoom,
                    as: 'paymentRooms',
                    include: [
                        {
                            model: modelRoom,
                            as: 'room',
                        },
                    ],
                },
            ],
        });
        return payments;
    }

    async cancelPaymentUser(id) {
        const payment = await modelPayment.findByPk(id);
        if (!payment) {
            throw new BadRequestError('Không tìm thấy thanh toán');
        }
        payment.status = 'cancelled';
        await payment.save();
        return payment;
    }

    async getDashboard(timeFilter = 'month') {
        try {
            // Xác định khoảng thời gian dựa trên filter
            let startDate, endDate;

            switch (timeFilter) {
                case 'day':
                    startDate = moment().startOf('day').toDate();
                    endDate = moment().endOf('day').toDate();
                    break;
                case 'week':
                    startDate = moment().startOf('week').toDate();
                    endDate = moment().endOf('week').toDate();
                    break;
                case 'month':
                    startDate = moment().startOf('month').toDate();
                    endDate = moment().endOf('month').toDate();
                    break;
                case 'year':
                    startDate = moment().startOf('year').toDate();
                    endDate = moment().endOf('year').toDate();
                    break;
                default:
                    startDate = moment().startOf('month').toDate();
                    endDate = moment().endOf('month').toDate();
            }

            // Lấy dữ liệu cơ bản
            const [totalRevenue, totalBookings, totalCustomers, roomStats, recentBookings] = await Promise.all([
                this.getRevenueStats(startDate, endDate),
                this.getBookingStats(startDate, endDate),
                this.getCustomerStats(startDate, endDate),
                this.getRoomStats(),
                this.getRecentBookings(5),
            ]);

            // Tính toán tăng trưởng so với kỳ trước
            const previousStartDate = moment(startDate)
                .subtract(
                    1,
                    timeFilter === 'year'
                        ? 'year'
                        : timeFilter === 'month'
                        ? 'month'
                        : timeFilter === 'week'
                        ? 'week'
                        : 'day',
                )
                .toDate();
            const previousEndDate = moment(endDate)
                .subtract(
                    1,
                    timeFilter === 'year'
                        ? 'year'
                        : timeFilter === 'month'
                        ? 'month'
                        : timeFilter === 'week'
                        ? 'week'
                        : 'day',
                )
                .toDate();

            const [previousRevenue, previousBookings, previousCustomers] = await Promise.all([
                this.getRevenueStats(previousStartDate, previousEndDate),
                this.getBookingStats(previousStartDate, previousEndDate),
                this.getCustomerStats(previousStartDate, previousEndDate),
            ]);

            // Tính phần trăm tăng trưởng
            const revenueGrowth =
                previousRevenue.total > 0
                    ? (((totalRevenue.total - previousRevenue.total) / previousRevenue.total) * 100).toFixed(1)
                    : 0;

            const bookingGrowth =
                previousBookings.total > 0
                    ? (((totalBookings.total - previousBookings.total) / previousBookings.total) * 100).toFixed(1)
                    : 0;

            const customerGrowth =
                previousCustomers.total > 0
                    ? (((totalCustomers.total - previousCustomers.total) / previousCustomers.total) * 100).toFixed(1)
                    : 0;

            // Tính tỷ lệ lấp đầy
            const occupancyRate = roomStats.total > 0 ? ((roomStats.occupied / roomStats.total) * 100).toFixed(1) : 0;

            return {
                revenue: {
                    current: totalRevenue.total,
                    previous: previousRevenue.total,
                    growth: parseFloat(revenueGrowth),
                },
                bookings: {
                    current: totalBookings.total,
                    previous: previousBookings.total,
                    growth: parseFloat(bookingGrowth),
                },
                customers: {
                    current: totalCustomers.total,
                    previous: previousCustomers.total,
                    growth: parseFloat(customerGrowth),
                },
                occupancy: {
                    current: parseFloat(occupancyRate),
                    previous: 82.3,
                    growth: 5.2,
                },
                rooms: {
                    total: roomStats.total,
                    available: roomStats.available,
                    occupied: roomStats.occupied,
                },
                averageRating: await this.getAverageRating(),
                totalReviews: await this.getTotalReviews(),
                recentBookings,
                recentActivities: await this.getRecentActivities(5),
            };
        } catch (error) {
            throw new BadRequestError(`Lỗi khi lấy dữ liệu dashboard: ${error.message}`);
        }
    }

    // Helper methods
    async getRevenueStats(startDate, endDate) {
        const payments = await modelPayment.findAll({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
                status: { [Op.in]: ['confirmed', 'completed'] },
            },
            attributes: ['totalPrice'],
        });

        const total = payments.reduce((sum, payment) => sum + (parseFloat(payment.totalPrice) || 0), 0);
        const count = payments.length;

        return { total, count };
    }

    async getBookingStats(startDate, endDate) {
        const total = await modelPayment.count({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
            },
        });

        return { total };
    }

    async getCustomerStats(startDate, endDate) {
        const total = await modelUser.count({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
                isAdmin: { [Op.ne]: 'admin' },
            },
        });

        return { total };
    }

    async getRoomStats() {
        const total = await modelRoom.count();

        // Đếm số phòng đang được sử dụng
        const today = new Date();

        // Tìm các payment có status confirmed hoặc completed
        const payments = await modelPayment.findAll({
            where: {
                status: { [Op.in]: ['confirmed', 'completed'] },
            },
            include: [
                {
                    model: modelPaymentRoom,
                    as: 'paymentRooms',
                    where: {
                        checkInDate: { [Op.lte]: today },
                        checkOutDate: { [Op.gt]: today },
                    },
                    required: true,
                },
            ],
        });

        // Lấy danh sách roomId unique đang được sử dụng
        const occupiedRoomIds = new Set();
        payments.forEach((payment) => {
            payment.paymentRooms.forEach((paymentRoom) => {
                occupiedRoomIds.add(paymentRoom.roomId);
            });
        });

        const occupied = occupiedRoomIds.size;
        const available = total - occupied;

        return { total, occupied, available };
    }

    async getRecentBookings(limit = 5) {
        const bookings = await modelPayment.findAll({
            include: [
                {
                    model: modelUser,
                    as: 'user',
                    attributes: ['fullName', 'avatar'],
                },
                {
                    model: modelPaymentRoom,
                    as: 'paymentRooms',
                    include: [
                        {
                            model: modelRoom,
                            as: 'room',
                            attributes: ['roomName', 'roomNumber'],
                        },
                    ],
                },
            ],
            order: [['createdAt', 'DESC']],
            limit,
        });

        return bookings.map((booking) => ({
            id: booking.id,
            customer: booking.fullName,
            room: booking.paymentRooms[0]?.room?.roomName || 'N/A',
            checkIn: booking.paymentRooms[0]?.checkInDate || booking.createdAt,
            amount: booking.totalPrice,
            status: booking.status,
            avatar:
                booking.user?.avatar ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(booking.fullName)}&background=1890ff&color=fff`,
        }));
    }

    async getRevenueChartData(timeFilter) {
        let groupFormat, startDate, endDate, labelFormat;

        switch (timeFilter) {
            case 'day':
                groupFormat = '%H';
                startDate = moment().startOf('day').toDate();
                endDate = moment().endOf('day').toDate();
                labelFormat = (hour) => `${hour}:00`;
                break;
            case 'week':
                groupFormat = '%w';
                startDate = moment().startOf('week').toDate();
                endDate = moment().endOf('week').toDate();
                labelFormat = (day) => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][parseInt(day)];
                break;
            case 'month':
                groupFormat = '%d';
                startDate = moment().startOf('month').toDate();
                endDate = moment().endOf('month').toDate();
                labelFormat = (day) => `T${day}`;
                break;
            case 'year':
                groupFormat = '%m';
                startDate = moment().startOf('year').toDate();
                endDate = moment().endOf('year').toDate();
                labelFormat = (month) => `T${month}`;
                break;
            default:
                groupFormat = '%d';
                startDate = moment().startOf('month').toDate();
                endDate = moment().endOf('month').toDate();
                labelFormat = (day) => `T${day}`;
        }

        // Lấy tất cả payments trong khoảng thời gian
        const payments = await modelPayment.findAll({
            where: {
                status: { [Op.in]: ['confirmed', 'completed'] },
                createdAt: { [Op.between]: [startDate, endDate] },
            },
            attributes: ['totalPrice', 'createdAt'],
            order: [['createdAt', 'ASC']],
        });

        // Nhóm theo period và tính tổng
        const result = {};
        payments.forEach((payment) => {
            let period;
            const date = moment(payment.createdAt);

            if (timeFilter === 'day') {
                period = date.format('HH');
            } else if (timeFilter === 'week') {
                period = date.day().toString();
            } else if (timeFilter === 'month') {
                period = date.date().toString();
            } else if (timeFilter === 'year') {
                period = date.format('MM');
            }

            if (!result[period]) {
                result[period] = { revenue: 0, bookings: 0 };
            }
            result[period].revenue += parseFloat(payment.totalPrice) || 0;
            result[period].bookings += 1;
        });

        // Tạo data đầy đủ cho tất cả các period
        let allPeriods = [];
        let current = moment(startDate);

        if (timeFilter === 'day') {
            // 24 giờ trong ngày
            for (let i = 0; i < 24; i++) {
                allPeriods.push(i.toString().padStart(2, '0'));
            }
        } else if (timeFilter === 'week') {
            // 7 ngày trong tuần (0-6)
            for (let i = 0; i < 7; i++) {
                allPeriods.push(i.toString());
            }
        } else if (timeFilter === 'month') {
            // Các ngày trong tháng
            const daysInMonth = moment(endDate).date();
            for (let i = 1; i <= daysInMonth; i++) {
                allPeriods.push(i.toString());
            }
        } else if (timeFilter === 'year') {
            // 12 tháng trong năm
            for (let i = 1; i <= 12; i++) {
                allPeriods.push(i.toString().padStart(2, '0'));
            }
        }

        // Format data cho chart với tất cả periods
        return allPeriods.map((period) => {
            const found = result[period];
            return {
                period: labelFormat(period),
                revenue: found ? found.revenue : 0,
                bookings: found ? found.bookings : 0,
            };
        });
    }

    async getOccupancyChartData() {
        const months = [];
        for (let i = 11; i >= 0; i--) {
            const month = moment().subtract(i, 'months');
            months.push(month.format('MM'));
        }

        // Lấy tổng số phòng
        const totalRooms = await modelRoom.count();

        // Lấy các payment trong 12 tháng gần nhất
        const startDate = moment().subtract(12, 'months').startOf('month').toDate();

        const payments = await modelPayment.findAll({
            where: {
                status: { [Op.in]: ['confirmed', 'completed'] },
                createdAt: { [Op.gte]: startDate },
            },
            include: [
                {
                    model: modelPaymentRoom,
                    as: 'paymentRooms',
                },
            ],
            order: [['createdAt', 'ASC']],
        });

        // Nhóm theo tháng và tính occupancy
        const monthlyData = {};

        payments.forEach((payment) => {
            const month = moment(payment.createdAt).format('MM');
            if (!monthlyData[month]) {
                monthlyData[month] = new Set();
            }
            payment.paymentRooms.forEach((paymentRoom) => {
                monthlyData[month].add(paymentRoom.roomId);
            });
        });

        // Tạo data với tất cả các tháng
        return months.map((month) => {
            const occupiedRooms = monthlyData[month] ? monthlyData[month].size : 0;
            const occupancy = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;

            return {
                month: `T${month}`,
                occupancy: Math.round(occupancy),
            };
        });
    }

    async getRoomTypeData() {
        const rooms = await modelRoom.findAll({
            attributes: ['roomType', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
            group: ['roomType'],
            raw: true,
        });

        const colors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300'];

        return rooms.map((item, index) => ({
            name: item.roomType,
            value: parseInt(item.count) || 0,
            color: colors[index % colors.length],
        }));
    }

    async getAverageRating() {
        // Mock data cho rating - trong thực tế sẽ có model Rating riêng
        // Tạm thời tính dựa trên số lượng booking thành công
        const successfulBookings = await modelPayment.count({
            where: {
                status: { [Op.in]: ['confirmed', 'completed'] },
            },
        });

        // Tính rating giả lập dựa trên số booking (càng nhiều booking càng cao rating)
        const baseRating = 4.0;
        const bonusRating = Math.min(0.8, successfulBookings / 1000); // Tối đa +0.8
        return parseFloat((baseRating + bonusRating).toFixed(1));
    }

    async getTotalReviews() {
        // Mock data - trong thực tế sẽ có model Review riêng
        const successfulBookings = await modelPayment.count({
            where: {
                status: { [Op.in]: ['confirmed', 'completed'] },
            },
        });

        // Giả sử 70% khách hàng để lại đánh giá
        return Math.floor(successfulBookings * 0.7);
    }

    async getRecentActivities(limit = 5) {
        const activities = [];

        // Lấy các booking gần đây
        const recentBookings = await modelPayment.findAll({
            include: [
                {
                    model: modelUser,
                    as: 'user',
                    attributes: ['fullName'],
                },
            ],
            order: [['createdAt', 'DESC']],
            limit: 3,
        });

        recentBookings.forEach((booking) => {
            activities.push({
                type: 'booking',
                message: `Đơn đặt phòng mới từ ${booking.fullName}`,
                time: moment(booking.createdAt).fromNow(),
                icon: 'shopping-cart',
            });
        });

        // Lấy các user mới đăng ký
        const recentUsers = await modelUser.findAll({
            where: { isAdmin: { [Op.ne]: 'admin' } },
            order: [['createdAt', 'DESC']],
            limit: 2,
        });

        recentUsers.forEach((user) => {
            activities.push({
                type: 'user',
                message: `Khách hàng mới: ${user.fullName}`,
                time: moment(user.createdAt).fromNow(),
                icon: 'user',
            });
        });

        // Thêm activities giả lập khác
        activities.push({
            type: 'review',
            message: `Đánh giá 5 sao từ khách hàng`,
            time: moment().subtract(15, 'minutes').fromNow(),
            icon: 'star',
        });

        activities.push({
            type: 'payment',
            message: `Thanh toán thành công cho đơn hàng`,
            time: moment().subtract(1, 'hour').fromNow(),
            icon: 'check-circle',
        });

        activities.push({
            type: 'maintenance',
            message: `Bảo trì phòng hoàn thành`,
            time: moment().subtract(2, 'hours').fromNow(),
            icon: 'home',
        });

        // Sắp xếp theo thời gian và giới hạn số lượng
        return activities.sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, limit);
    }
}

module.exports = new PaymentService();
