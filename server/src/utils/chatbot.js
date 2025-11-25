const Groq = require('groq-sdk');
require('dotenv').config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const Room = require('../models/room.model');
const Payment = require('../models/payment.model');
const PaymentRoom = require('../models/paymentRoom.model');

// Lấy lịch đã đặt của 1 phòng bằng Sequelize
async function getBookedDates(roomId) {
    const bookings = await PaymentRoom.findAll({
        where: { roomId },
        include: [
            {
                model: Payment,
                as: 'payment',
                where: {
                    status: ['pending', 'confirmed', 'completed'], // không lấy cancelled
                },
                required: true,
            },
        ],
    });

    return bookings.map((b) => ({
        checkIn: b.checkInDate,
        checkOut: b.checkOutDate,
    }));
}

// AI tư vấn khách sạn
async function askHotelAssistant(question) {
    try {
        const rooms = await Room.findAll();

        let roomData = '';

        for (const room of rooms) {
            const bookedDates = await getBookedDates(room.id);

            const bookedText =
                bookedDates.length > 0
                    ? bookedDates
                          .map(
                              (d) =>
                                  `Đã đặt từ ${d.checkIn.toLocaleDateString(
                                      'vi-VN',
                                  )} đến ${d.checkOut.toLocaleDateString('vi-VN')}`,
                          )
                          .join(', ')
                    : 'Chưa có ai đặt';

            roomData += `
Tên phòng: ${room.roomName}
Loại: ${room.roomType}
Giá: ${room.pricePerNight.toLocaleString('vi-VN')}đ ${room.discount > 0 ? `(Giảm ${room.discount}%)` : ''}
Sức chứa: ${room.maxAdults} NL + ${room.maxChildren} TE
Tiện nghi: ${room.amenities || 'Không có'}
Tầng: ${room.floor || 'Không rõ'}
Tình trạng đặt: ${bookedText}
----------------------------------------\n`;
        }

        const prompt = `
Bạn là nhân viên khách sạn thân thiện. 
Dưới đây là danh sách phòng và lịch đặt:

${roomData}

Khách hỏi: "${question}"

Nhiệm vụ:
- Gợi ý phòng phù hợp theo nhu cầu khách.
- Kiểm tra phòng trống (dựa vào lịch đặt).
- Nếu có phòng trống: gợi ý thêm dịch vụ ăn sáng, spa, xe đưa đón.
- Trả lời tự nhiên, thân thiện, dễ hiểu.
        `;

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'system',
                    content: 'Bạn là nhân viên khách sạn thân thiện, trả lời tự nhiên, rõ ràng, dễ hiểu.',
                },
                { role: 'user', content: prompt },
            ],
        });

        return completion.choices[0].message.content;
    } catch (error) {
        console.error(error);
        return 'Xin lỗi, hệ thống đang gặp lỗi khi tư vấn phòng. Vui lòng thử lại!';
    }
}

module.exports = { askHotelAssistant };
