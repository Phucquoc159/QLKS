const modelCounpon = require('../models/counpon.model');

class CouponService {
    async create({ nameCoupon, discount, quantity, startDate, endDate, minPrice }) {
        const coupon = await modelCounpon.create({
            nameCoupon,
            discount,
            quantity,
            startDate,
            endDate,
            minPrice,
        });
        return coupon;
    }

    async findAll() {
        const coupons = await modelCounpon.findAll();
        return coupons;
    }

    async update({ id, nameCoupon, discount, quantity, startDate, endDate, minPrice }) {
        const coupon = await modelCounpon.findOne({ where: { id } });
        if (!coupon) {
            throw new BadRequestError('Mã giảm giá không tồn tại');
        }
        coupon.nameCoupon = nameCoupon;
        coupon.discount = discount;
        coupon.quantity = quantity;
        coupon.startDate = startDate;
        coupon.endDate = endDate;
        coupon.minPrice = minPrice;
        await coupon.save();
        return coupon;
    }

    async delete(id) {
        const coupon = await modelCounpon.destroy({ where: { id } });
        return coupon;
    }

    async findById(id) {
        const coupon = await modelCounpon.findOne({ where: { id } });
        return coupon;
    }
}

module.exports = new CouponService();
