const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Pesapal configuration
const Pesapal = require('pesapaljs');
const pesapal = new Pesapal({
    consumerKey: process.env.PESAPAL_CONSUMER_KEY,
    consumerSecret: process.env.PESAPAL_CONSUMER_SECRET,
    environment: 'sandbox' // Change to 'production' when live
});

// Mock database for demo (use a real database in production)
const stalls = {
    'GREMA-1234': { 
        businessPhone: '+256771234567', 
        isActive: false 
    }
};

// OTP simulation endpoint
app.post('/api/send-otp', (req, res) => {
    const { phoneNumber } = req.body;
    // In a real application, integrate with an SMS service like Twilio
    const otp = Math.floor(1000 + Math.random() * 9000);
    console.log(`OTP for ${phoneNumber}: ${otp}`); // Log for demo purposes
    res.json({ success: true, message: 'OTP sent successfully' });
});

// Stall verification endpoint
app.post('/api/verify-stall', (req, res) => {
    const { stallNumber, telephoneNumber } = req.body;
    
    const stall = stalls[stallNumber];
    if (!stall || stall.businessPhone !== telephoneNumber) {
        return res.status(400).json({ error: 'Invalid stall number or telephone number' });
    }
    
    res.json({ 
        success: true, 
        isActive: stall.isActive,
        message: 'Stall verified successfully'
    });
});

// Pesapal payment initialization endpoint
app.post('/api/initiate-payment', async (req, res) => {
    try {
        const { amount, email, phone, reference } = req.body;
        
        const paymentData = {
            amount: amount,
            currency: 'KES',
            description: 'Stall Renewal Payment',
            callback_url: 'https://yourdomain.com/payment-callback',
            cancellation_url: 'https://yourdomain.com/payment-cancelled',
            notification_id: process.env.PESAPAL_NOTIFICATION_ID,
            billing_address: {
                email_address: email,
                phone_number: phone
            }
        };
        
        const response = await pesapal.orderInitiate(paymentData, reference);
        res.json({ redirectUrl: response.redirect_url });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Payment callback handler
app.get('/api/payment-callback', async (req, res) => {
    const { orderTrackingId, orderMerchantReference } = req.query;
    
    try {
        const status = await pesapal.orderStatus(orderTrackingId);
        // Update your database with payment status
        console.log(`Payment ${status} for reference: ${orderMerchantReference}`);
        res.redirect(`https://yourdomain.com/payment-status?status=${status}`);
    } catch (error) {
        res.status(500).redirect('https://yourdomain.com/payment-error');
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));