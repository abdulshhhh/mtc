/**
 * MOCKED Twilio Service
 * ─────────────────────────────────────────────────────────────
 * All SMS and voice calls are simulated in this demo mode.
 * Nothing is actually sent — all output goes to the console.
 *
 * To enable real Twilio:
 *   1. Run:  npm install twilio
 *   2. Set real credentials in .env:
 *        TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxx
 *        TWILIO_AUTH_TOKEN=your_real_auth_token
 *        TWILIO_PHONE_NUMBER=+1xxxxxxxxxx
 *   3. Replace this file with the real implementation below.
 * ─────────────────────────────────────────────────────────────
 */

class TwilioService {
    constructor() {
        this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '+911234567890';
        this.isMocked = true;
        console.log('[TwilioService] Running in MOCK mode — no real SMS/calls will be sent.');
    }

    async sendEmergencyAlerts(contacts, location, mapsLink, timestamp) {
        const results = [];
        const message = this.formatEmergencyMessage(location, mapsLink, timestamp);

        console.log('\n' + '═'.repeat(60));
        console.log('🚨  MOCK EMERGENCY ALERT TRIGGERED');
        console.log('═'.repeat(60));

        for (const contact of contacts) {
            try {
                const smsResult = await this.sendSMS(contact.phone, message);
                const callResult = await this.makeEmergencyCall(contact.phone, location);

                results.push({
                    contact: contact.name,
                    phone: contact.phone,
                    sms: smsResult,
                    call: callResult,
                    status: 'success'
                });

            } catch (error) {
                console.error(`[MOCK] Failed for ${contact.name}:`, error.message);
                results.push({
                    contact: contact.name,
                    phone: contact.phone,
                    error: error.message,
                    status: 'failed'
                });
            }
        }

        console.log('═'.repeat(60) + '\n');
        return results;
    }

    async sendSMS(to, message) {
        // Simulate network delay
        await this._delay(300);

        const mockSid = 'MOCK_SM_' + Math.random().toString(36).substr(2, 16).toUpperCase();

        console.log(`\n📱 [MOCK SMS] → ${to}`);
        console.log('─'.repeat(50));
        console.log(message);
        console.log('─'.repeat(50));
        console.log(`   SID: ${mockSid} | Status: delivered (mocked)`);

        return {
            messageId: mockSid,
            status: 'delivered',
            to,
            from: this.fromNumber,
            timestamp: new Date().toISOString(),
            mocked: true
        };
    }

    async makeEmergencyCall(to, location) {
        // Simulate network delay
        await this._delay(200);

        const mockCallSid = 'MOCK_CA_' + Math.random().toString(36).substr(2, 16).toUpperCase();

        const voiceScript = `
            Emergency SOS alert! The user needs immediate assistance.
            Their current location is latitude ${location.latitude},
            longitude ${location.longitude}.
            Please check your SMS for the exact location and Google Maps link.
            This is an automated emergency message.
        `.trim().replace(/\s+/g, ' ');

        console.log(`\n📞 [MOCK CALL] → ${to}`);
        console.log('─'.repeat(50));
        console.log(`   Script: "${voiceScript}"`);
        console.log(`   SID: ${mockCallSid} | Status: completed (mocked)`);

        return {
            callId: mockCallSid,
            status: 'completed',
            to,
            from: this.fromNumber,
            timestamp: new Date().toISOString(),
            mocked: true
        };
    }

    formatEmergencyMessage(location, mapsLink, timestamp) {
        const formattedTime = new Date(timestamp).toLocaleString();

        return [
            '🚨 SOS EMERGENCY ALERT 🚨',
            '',
            'I need immediate help! This is my live location:',
            '',
            '📍 Location:',
            `   Latitude:  ${location.latitude}`,
            `   Longitude: ${location.longitude}`,
            `   Accuracy:  ±${Math.round(location.accuracy || 0)}m`,
            '',
            `🗺️  Google Maps: ${mapsLink}`,
            '',
            `⏰ Time: ${formattedTime}`,
            '',
            'Please track my live location and contact authorities immediately.',
            '',
            '— Safety Shield Emergency System (DEMO MODE)'
        ].join('\n');
    }

    async sendLocationUpdate(to, location, mapsLink) {
        const updateMessage = [
            '📍 Location Update',
            `Position: ${location.latitude}, ${location.longitude}`,
            `Track live: ${mapsLink}`,
            `Time: ${new Date().toLocaleString()}`
        ].join('\n');

        return this.sendSMS(to, updateMessage);
    }

    _delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = TwilioService;

/*
 * ─────────────────────────────────────────────────────────────────────────────
 * REAL TWILIO IMPLEMENTATION (uncomment when you have real credentials)
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * const twilio = require('twilio');
 *
 * class TwilioService {
 *     constructor() {
 *         this.client = twilio(
 *             process.env.TWILIO_ACCOUNT_SID,
 *             process.env.TWILIO_AUTH_TOKEN
 *         );
 *         this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
 *     }
 *
 *     async sendSMS(to, message) {
 *         const result = await this.client.messages.create({
 *             body: message, to, from: this.fromNumber
 *         });
 *         return { messageId: result.sid, status: result.status };
 *     }
 *
 *     async makeEmergencyCall(to, location) {
 *         const twiml = new twilio.twiml.VoiceResponse();
 *         twiml.say(`Emergency SOS! Location: ${location.latitude}, ${location.longitude}`, { voice: 'alice' });
 *         const call = await this.client.calls.create({
 *             twiml: twiml.toString(), to, from: this.fromNumber
 *         });
 *         return { callId: call.sid, status: call.status };
 *     }
 * }
 *
 * module.exports = TwilioService;
 * ─────────────────────────────────────────────────────────────────────────────
 */
