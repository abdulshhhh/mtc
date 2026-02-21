module.exports = {
    server: {
        port: process.env.PORT || 3000,
        env: process.env.NODE_ENV || 'development'
    },

    // Twilio (mocked in demo mode — no real credentials needed)
    twilio: {
        accountSid: process.env.TWILIO_ACCOUNT_SID || 'MOCK_ACCOUNT_SID',
        authToken: process.env.TWILIO_AUTH_TOKEN || 'MOCK_AUTH_TOKEN',
        phoneNumber: process.env.TWILIO_PHONE_NUMBER || '+911234567890',
        mocked: true
    },

    // Emergency contacts — your number used for demo
    emergencyContacts: {
        primary: process.env.EMERGENCY_CONTACT_1 || '+918190814606',
        secondary: process.env.EMERGENCY_CONTACT_2 || '+918190814606',
        police: process.env.POLICE_EMERGENCY_NUMBER || '100'
    },

    // Location tracking
    location: {
        updateInterval: 5000,
        maxHistoryLength: 100,
        highAccuracy: true
    },

    // SOS detection
    sos: {
        keyPressWindow: 2000,   // milliseconds
        requiredPresses: 3,
        cancelPin: process.env.SOS_CANCEL_PIN || '1234'
    },

    // Rate limiting
    rateLimit: {
        windowMs: 15 * 60 * 1000,
        max: 100
    },

    // Security
    security: {
        allowedOrigins: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
        jwtSecret: process.env.JWT_SECRET || 'mock-secret-key-change-in-production'
    }
};
