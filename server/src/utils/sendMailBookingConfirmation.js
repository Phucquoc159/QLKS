const { google } = require('googleapis');
const nodemailer = require('nodemailer');
require('dotenv').config();

const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI;
const REFRESH_TOKEN = process.env.REFRESH_TOKEN;

const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });

const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
    }).format(price);
};

const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
};

const SendMailBookingConfirmation = async (paymentData, paymentRooms) => {
    try {
        const accessToken = await oAuth2Client.getAccessToken();
        const transport = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                type: 'OAuth2',
                user: process.env.EMAIL_USER,
                clientId: CLIENT_ID,
                clientSecret: CLIENT_SECRET,
                refreshToken: REFRESH_TOKEN,
                accessToken: accessToken,
            },
        });

        // Tạo HTML cho danh sách phòng
        const roomsList = paymentRooms
            .map((room, index) => {
                const checkIn = formatDate(room.checkInDate);
                const checkOut = formatDate(room.checkOutDate);
                const nights = Math.ceil(
                    (new Date(room.checkOutDate) - new Date(room.checkInDate)) / (1000 * 60 * 60 * 24),
                );
                return `
                    <tr>
                        <td style="padding: 12px; border-bottom: 1px solid #e0e0e0;">
                            <strong>${index + 1}. ${room.room?.roomName || 'N/A'}</strong><br/>
                            <span style="color: #666; font-size: 14px;">
                                Phòng ${room.room?.roomNumber || 'N/A'} • ${room.room?.roomType || 'N/A'} • Tầng ${room.room?.floor || 'N/A'}
                            </span>
                        </td>
                        <td style="padding: 12px; border-bottom: 1px solid #e0e0e0; text-align: center;">
                            ${checkIn}<br/>
                            <span style="color: #666; font-size: 12px;">đến</span><br/>
                            ${checkOut}
                        </td>
                        <td style="padding: 12px; border-bottom: 1px solid #e0e0e0; text-align: center;">
                            ${nights} đêm
                        </td>
                        <td style="padding: 12px; border-bottom: 1px solid #e0e0e0; text-align: right;">
                            ${formatPrice(room.price)}
                        </td>
                    </tr>
                `;
            })
            .join('');

        const getStatusText = (status) => {
            const statusMap = {
                pending: 'Chờ xác nhận',
                confirmed: 'Đã xác nhận',
                completed: 'Hoàn thành',
                cancelled: 'Đã hủy',
            };
            return statusMap[status] || status;
        };

        const getStatusColor = (status) => {
            const colorMap = {
                pending: '#ff9800',
                confirmed: '#4caf50',
                completed: '#2196f3',
                cancelled: '#f44336',
            };
            return colorMap[status] || '#666';
        };

        const getPaymentMethodText = (method) => {
            const methodMap = {
                cash: 'Thanh toán tại khách sạn',
                momo: 'Ví MoMo',
                vnpay: 'VNPay',
            };
            return methodMap[method] || method;
        };

        const info = await transport.sendMail({
            from: `"Thiên Nhiên Hotel" <${process.env.EMAIL_USER}>`,
            to: paymentData.email,
            subject: `Xác nhận đặt phòng thành công - Mã đặt phòng: ${paymentData.id}`,
            html: `
            <!DOCTYPE html>
            <html lang="vi">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        background-color: #f5f5f5;
                        margin: 0;
                        padding: 0;
                        color: #333;
                    }
                    .container {
                        max-width: 650px;
                        margin: 20px auto;
                        background-color: #ffffff;
                        border-radius: 12px;
                        overflow: hidden;
                        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                    }
                    .header {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        padding: 40px 30px;
                        color: #ffffff;
                        text-align: center;
                    }
                    .header h1 {
                        margin: 0;
                        font-size: 28px;
                        font-weight: 600;
                    }
                    .header p {
                        margin: 10px 0 0 0;
                        font-size: 16px;
                        opacity: 0.9;
                    }
                    .content {
                        padding: 30px;
                    }
                    .success-badge {
                        background-color: #4caf50;
                        color: white;
                        padding: 8px 16px;
                        border-radius: 20px;
                        display: inline-block;
                        font-size: 14px;
                        font-weight: 600;
                        margin-bottom: 20px;
                    }
                    .info-section {
                        background-color: #f8f9fa;
                        border-radius: 8px;
                        padding: 20px;
                        margin-bottom: 25px;
                    }
                    .info-section h2 {
                        margin: 0 0 15px 0;
                        font-size: 18px;
                        color: #667eea;
                        border-bottom: 2px solid #667eea;
                        padding-bottom: 10px;
                    }
                    .info-row {
                        display: flex;
                        justify-content: space-between;
                        padding: 10px 0;
                        border-bottom: 1px solid #e0e0e0;
                    }
                    .info-row:last-child {
                        border-bottom: none;
                    }
                    .info-label {
                        font-weight: 600;
                        color: #666;
                    }
                    .info-value {
                        color: #333;
                        text-align: right;
                    }
                    .rooms-table {
                        width: 100%;
                        border-collapse: collapse;
                        margin: 20px 0;
                        background-color: #fff;
                        border-radius: 8px;
                        overflow: hidden;
                    }
                    .rooms-table thead {
                        background-color: #667eea;
                        color: white;
                    }
                    .rooms-table th {
                        padding: 15px;
                        text-align: left;
                        font-weight: 600;
                    }
                    .rooms-table td {
                        padding: 12px;
                        border-bottom: 1px solid #e0e0e0;
                    }
                    .total-section {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 25px;
                        border-radius: 8px;
                        margin-top: 20px;
                        text-align: center;
                    }
                    .total-section .total-label {
                        font-size: 18px;
                        margin-bottom: 10px;
                        opacity: 0.9;
                    }
                    .total-section .total-amount {
                        font-size: 32px;
                        font-weight: 700;
                        margin: 0;
                    }
                    .booking-id {
                        background-color: #fff3cd;
                        border: 2px dashed #ffc107;
                        border-radius: 8px;
                        padding: 15px;
                        text-align: center;
                        margin: 20px 0;
                    }
                    .booking-id-label {
                        font-size: 12px;
                        color: #856404;
                        margin-bottom: 5px;
                    }
                    .booking-id-value {
                        font-size: 24px;
                        font-weight: 700;
                        color: #856404;
                        font-family: 'Courier New', monospace;
                    }
                    .note-section {
                        background-color: #e3f2fd;
                        border-left: 4px solid #2196f3;
                        padding: 15px;
                        margin: 20px 0;
                        border-radius: 4px;
                    }
                    .note-section h3 {
                        margin: 0 0 10px 0;
                        color: #1976d2;
                        font-size: 16px;
                    }
                    .note-section ul {
                        margin: 0;
                        padding-left: 20px;
                        color: #555;
                    }
                    .note-section li {
                        margin: 5px 0;
                    }
                    .footer {
                        background-color: #f8f9fa;
                        padding: 25px;
                        text-align: center;
                        color: #666;
                        font-size: 14px;
                    }
                    .footer strong {
                        color: #667eea;
                    }
                    .contact-info {
                        margin-top: 15px;
                        padding-top: 15px;
                        border-top: 1px solid #e0e0e0;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>✨ Đặt phòng thành công!</h1>
                        <p>Cảm ơn bạn đã chọn Thiên Nhiên Hotel</p>
                    </div>
                    
                    <div class="content">
                        <div class="success-badge">✓ Đã xác nhận</div>
                        
                        <div class="booking-id">
                            <div class="booking-id-label">Mã đặt phòng của bạn</div>
                            <div class="booking-id-value">#${paymentData.id}</div>
                        </div>

                        <div class="info-section">
                            <h2>📋 Thông tin đặt phòng</h2>
                            <div class="info-row">
                                <span class="info-label">Trạng thái:</span>
                                <span class="info-value" style="color: ${getStatusColor(paymentData.status)}; font-weight: 600;">
                                    ${getStatusText(paymentData.status)}
                                </span>
                            </div>
                            <div class="info-row">
                                <span class="info-label">Phương thức thanh toán:</span>
                                <span class="info-value">${getPaymentMethodText(paymentData.paymentMethod)}</span>
                            </div>
                            ${paymentData.nameCoupon ? `
                            <div class="info-row">
                                <span class="info-label">Mã giảm giá:</span>
                                <span class="info-value" style="color: #4caf50; font-weight: 600;">${paymentData.nameCoupon}</span>
                            </div>
                            ` : ''}
                        </div>

                        <div class="info-section">
                            <h2>👤 Thông tin khách hàng</h2>
                            <div class="info-row">
                                <span class="info-label">Họ và tên:</span>
                                <span class="info-value">${paymentData.fullName}</span>
                            </div>
                            <div class="info-row">
                                <span class="info-label">Email:</span>
                                <span class="info-value">${paymentData.email}</span>
                            </div>
                            <div class="info-row">
                                <span class="info-label">Số điện thoại:</span>
                                <span class="info-value">${paymentData.phone}</span>
                            </div>
                        </div>

                        <div class="info-section">
                            <h2>🏨 Chi tiết phòng đã đặt</h2>
                            <table class="rooms-table">
                                <thead>
                                    <tr>
                                        <th>Phòng</th>
                                        <th style="text-align: center;">Ngày nhận/trả</th>
                                        <th style="text-align: center;">Số đêm</th>
                                        <th style="text-align: right;">Giá</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${roomsList}
                                </tbody>
                            </table>
                        </div>

                        <div class="total-section">
                            <div class="total-label">Tổng thanh toán</div>
                            <div class="total-amount">${formatPrice(paymentData.totalPrice)}</div>
                        </div>

                        <div class="note-section">
                            <h3>📌 Lưu ý quan trọng:</h3>
                            <ul>
                                <li>Vui lòng mang theo CMND/CCCD khi check-in</li>
                                <li>Check-in: 14:00 | Check-out: 12:00</li>
                                <li>Hủy phòng miễn phí trước 24 giờ</li>
                                <li>Giữ mã đặt phòng để tra cứu thông tin</li>
                                <li>Nếu có thắc mắc, vui lòng liên hệ hotline: 1900-xxxx</li>
                            </ul>
                        </div>

                        <div class="contact-info">
                            <p><strong>Thiên Nhiên Hotel</strong></p>
                            <p>📧 Email: support@thiennhiênhotel.com | 📞 Hotline: 1900-xxxx</p>
                            <p>Cảm ơn bạn đã tin tưởng và lựa chọn dịch vụ của chúng tôi!</p>
                        </div>
                    </div>

                    <div class="footer">
                        <p>Email này được gửi tự động từ hệ thống đặt phòng của Thiên Nhiên Hotel.</p>
                        <p>Vui lòng không trả lời email này.</p>
                    </div>
                </div>
            </body>
            </html>
            `,
        });

        console.log('Booking confirmation email sent:', info.messageId);
        return info;
    } catch (error) {
        console.error('Error sending booking confirmation email:', error);
        throw error;
    }
};

module.exports = SendMailBookingConfirmation;

