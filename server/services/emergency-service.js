/**
 * EmergencyService
 * In-memory store for demo mode.
 * Replace with a real database (MongoDB, PostgreSQL, etc.) for production.
 */
class EmergencyService {
    constructor() {
        this.emergencies = [];
        this.locationHistory = new Map();
    }

    async logEmergency(emergencyData) {
        const emergency = {
            id: emergencyData.sosId,
            ...emergencyData,
            receivedAt: new Date().toISOString(),
            status: 'active'
        };

        this.emergencies.push(emergency);
        this.locationHistory.set(emergencyData.sosId, []);

        console.log(`[EmergencyService] Emergency logged → ID: ${emergency.id}`);
        return emergency;
    }

    async updateLocation(sosId, location) {
        const history = this.locationHistory.get(sosId) || [];
        history.push({ location, timestamp: new Date().toISOString() });

        // Keep only last 50 entries
        if (history.length > 50) history.shift();

        this.locationHistory.set(sosId, history);

        const emergency = this.emergencies.find(e => e.id === sosId);
        if (emergency) {
            emergency.lastLocation = location;
            emergency.lastUpdate = new Date().toISOString();
        }

        return { success: true };
    }

    async addLocationUpdate(sosId, location, timestamp) {
        const history = this.locationHistory.get(sosId) || [];
        history.push({ location, timestamp: timestamp || new Date().toISOString() });

        // Keep only last 50 entries
        if (history.length > 50) history.shift();

        this.locationHistory.set(sosId, history);
        return { success: true };
    }

    async getLocationHistory(sosId) {
        return this.locationHistory.get(sosId) || [];
    }

    async notifyAuthorities(alertData) {
        console.log('\n🚔 [MOCK] AUTHORITIES NOTIFIED:');
        console.log(`   SOS ID :  ${alertData.sosId}`);
        console.log(`   Message:  ${alertData.message}`);
        console.log(`   Priority: ${alertData.priority}`);
        console.log(`   Lat/Lng:  ${alertData.location.latitude}, ${alertData.location.longitude}`);
        console.log(`   Time:     ${alertData.timestamp}`);

        return {
            notified: true,
            reference: `AUTH-${Date.now()}`,
            timestamp: new Date().toISOString(),
            mocked: true
        };
    }

    async logCancellation(sosId, timestamp) {
        const emergency = this.emergencies.find(e => e.id === sosId);
        if (emergency) {
            emergency.status = 'cancelled';
            emergency.cancelledAt = timestamp || new Date().toISOString();
        }

        console.log(`[EmergencyService] SOS cancelled → ID: ${sosId}`);
        return { success: true };
    }

    async getEmergencyStats() {
        return {
            total: this.emergencies.length,
            active: this.emergencies.filter(e => e.status === 'active').length,
            cancelled: this.emergencies.filter(e => e.status === 'cancelled').length
        };
    }
}

module.exports = EmergencyService;
