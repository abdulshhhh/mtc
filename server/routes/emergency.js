const express = require('express');
const router = express.Router();
const EmergencyService = require('../services/emergency-service');
const TwilioService = require('../services/twilio-service');

const emergencyService = new EmergencyService();
const twilioService = new TwilioService();

// In-memory active SOS sessions (use Redis in production)
const activeSOS = new Map();

// ─── POST /api/emergency/sos ─────────────────────────────────────────────────
router.post('/sos', async (req, res) => {
    try {
        const { sosId, location, mapsLink, timestamp } = req.body;

        if (!sosId || !location || !mapsLink) {
            return res.status(400).json({ error: 'Missing required fields: sosId, location, mapsLink' });
        }

        // Store session
        activeSOS.set(sosId, {
            id: sosId,
            location,
            mapsLink,
            timestamp,
            status: 'active',
            contactsNotified: false,
            authoritiesNotified: false
        });

        // Emergency contacts from env
        const emergencyContacts = [
            { name: 'Father', phone: process.env.EMERGENCY_CONTACT_1 },
            { name: 'Brother', phone: process.env.EMERGENCY_CONTACT_2 }
        ];

        // Send (mocked) SMS + call alerts
        const smsResults = await twilioService.sendEmergencyAlerts(
            emergencyContacts,
            location,
            mapsLink,
            timestamp
        );

        // Update session
        const session = activeSOS.get(sosId);
        if (session) {
            session.contactsNotified = true;
            activeSOS.set(sosId, session);
        }

        // Log emergency
        await emergencyService.logEmergency({ sosId, location, contacts: emergencyContacts, timestamp });

        res.json({
            success: true,
            message: 'Emergency alerts sent successfully (MOCKED)',
            smsResults,
            sosId
        });

    } catch (error) {
        console.error('Error in SOS endpoint:', error);
        res.status(500).json({ error: 'Failed to process emergency alert', details: error.message });
    }
});

// ─── POST /api/emergency/location ───────────────────────────────────────────
router.post('/location', async (req, res) => {
    try {
        const { sosId, location } = req.body;

        if (!sosId || !location) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const session = activeSOS.get(sosId);
        if (session) {
            session.location = location;
            session.lastUpdate = new Date().toISOString();
            activeSOS.set(sosId, session);
        }

        await emergencyService.updateLocation(sosId, location);

        console.log(`[LOCATION] Updated for ${sosId} → lat:${location.latitude}, lng:${location.longitude}`);

        res.json({ success: true, message: 'Location updated' });

    } catch (error) {
        console.error('Error updating location:', error);
        res.status(500).json({ error: 'Failed to update location' });
    }
});

// ─── POST /api/emergency/location-update ────────────────────────────────────
router.post('/location-update', async (req, res) => {
    try {
        const { sosId, location, timestamp } = req.body;

        if (!sosId || !location) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        await emergencyService.addLocationUpdate(sosId, location, timestamp);

        console.log(`[LOCATION-UPDATE] ${sosId} → lat:${location.latitude}, lng:${location.longitude}`);

        res.json({ success: true, message: 'Location update received' });

    } catch (error) {
        console.error('Error processing location update:', error);
        res.status(500).json({ error: 'Failed to process location update' });
    }
});

// ─── POST /api/emergency/authorities ────────────────────────────────────────
router.post('/authorities', async (req, res) => {
    try {
        const { sosId, location, timestamp } = req.body;

        if (!sosId || !location) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const authorityAlert = {
            sosId,
            location,
            timestamp,
            message: 'EMERGENCY SOS ALERT - Immediate assistance required',
            priority: 'HIGH'
        };

        await emergencyService.notifyAuthorities(authorityAlert);

        const session = activeSOS.get(sosId);
        if (session) {
            session.authoritiesNotified = true;
            activeSOS.set(sosId, session);
        }

        res.json({
            success: true,
            message: 'Emergency services notified',
            reference: `AUTH-${Date.now()}`,
            simulated: true
        });

    } catch (error) {
        console.error('Error notifying authorities:', error);
        res.status(500).json({ error: 'Failed to notify authorities' });
    }
});

// ─── POST /api/emergency/cancel ─────────────────────────────────────────────
router.post('/cancel', async (req, res) => {
    try {
        const { sosId, timestamp } = req.body;

        if (!sosId) {
            return res.status(400).json({ error: 'Missing SOS ID' });
        }

        activeSOS.delete(sosId);
        await emergencyService.logCancellation(sosId, timestamp);

        console.log(`[CANCEL] SOS ${sosId} cancelled at ${timestamp}`);

        res.json({ success: true, message: 'SOS cancelled successfully' });

    } catch (error) {
        console.error('Error cancelling SOS:', error);
        res.status(500).json({ error: 'Failed to cancel SOS' });
    }
});

// ─── GET /api/emergency/status/:sosId ───────────────────────────────────────
router.get('/status/:sosId', (req, res) => {
    const { sosId } = req.params;
    const session = activeSOS.get(sosId);

    if (!session) {
        return res.status(404).json({ error: 'SOS session not found' });
    }

    res.json({ success: true, status: session });
});

// ─── GET /api/emergency/locations/:sosId ────────────────────────────────────
router.get('/locations/:sosId', async (req, res) => {
    try {
        const locations = await emergencyService.getLocationHistory(req.params.sosId);
        res.json({ success: true, locations });
    } catch (error) {
        console.error('Error fetching location history:', error);
        res.status(500).json({ error: 'Failed to fetch location history' });
    }
});

module.exports = router;
