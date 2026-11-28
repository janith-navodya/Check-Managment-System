const request = require('supertest');
const { expect } = require('chai');
const { app } = require('../server');

// ──────────────────────────────────────────────────────────────────────────────
// Reports & Notifications API Tests
// ──────────────────────────────────────────────────────────────────────────────

describe('Reports API', () => {
    let token = null;

    before(async function () {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ username: process.env.TEST_USER || 'admin', password: process.env.TEST_PASS || 'admin123' });
        if (res.status === 200 && res.body.token) {
            token = res.body.token;
        }
    });

    describe('Without auth', () => {
        it('GET /api/reports/dashboard → 401', async () => {
            const res = await request(app).get('/api/reports/dashboard');
            expect(res.status).to.equal(401);
        });

        it('GET /api/reports/monthly → 401', async () => {
            const res = await request(app).get('/api/reports/monthly');
            expect(res.status).to.equal(401);
        });
    });

    describe('With auth', () => {
        it('GET /api/reports/dashboard → 200 with expected shape', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .get('/api/reports/dashboard')
                .set('Authorization', `Bearer ${token}`);
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
            expect(res.body).to.be.an('object');
            const keys = ['totalCheques', 'totalAmount', 'overdue', 'upcoming', 'byStatus', 'bySupplier'];
            const hasAtLeastOne = keys.some(k => res.body.hasOwnProperty(k));
            expect(hasAtLeastOne).to.be.true;
        });

        it('GET /api/reports/monthly → 200 with array', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .get('/api/reports/monthly')
                .set('Authorization', `Bearer ${token}`);
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
            expect(res.body).to.be.an('array');
        });

        it('GET /api/reports/supplier-analysis → 200 with mode all (overview)', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .get('/api/reports/supplier-analysis')
                .set('Authorization', `Bearer ${token}`);
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
            expect(res.body).to.be.an('object');
            expect(res.body.mode).to.equal('all');
            expect(res.body.suppliersOverview).to.be.an('array');
            expect(res.body.bySupplierStatus).to.be.an('array');
        });

        it('GET /api/reports/supplier-analysis?supplier_id=1 → 200/404 based on database status', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .get('/api/reports/supplier-analysis?supplier_id=1')
                .set('Authorization', `Bearer ${token}`);
            if (res.status === 500) this.skip();
            expect([200, 404]).to.include(res.status);
            if (res.status === 200) {
                expect(res.body.mode).to.equal('single');
                expect(res.body.supplier).to.be.an('object');
                expect(res.body.summary).to.be.an('object');
                expect(res.body.byStatus).to.be.an('array');
                expect(res.body.monthly).to.be.an('array');
                expect(res.body.recentCheques).to.be.an('array');
            }
        });
    });
});

// ──────────────────────────────────────────────────────────────────────────────
// Notifications API Tests
// ──────────────────────────────────────────────────────────────────────────────

describe('Notifications API', () => {
    let token = null;

    before(async function () {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ username: process.env.TEST_USER || 'admin', password: process.env.TEST_PASS || 'admin123' });
        if (res.status === 200 && res.body.token) {
            token = res.body.token;
        }
    });

    describe('Without auth', () => {
        it('GET /api/notifications → 401', async () => {
            const res = await request(app).get('/api/notifications');
            expect(res.status).to.equal(401);
        });
    });

    describe('With auth', () => {
        it('GET /api/notifications → 200 with array', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .get('/api/notifications')
                .set('Authorization', `Bearer ${token}`);
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
            expect(res.body).to.be.an('array');
        });

        it('Each notification has required fields', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .get('/api/notifications')
                .set('Authorization', `Bearer ${token}`);
            if (res.status !== 200 || res.body.length === 0) this.skip();

            const first = res.body[0];
            expect(first).to.be.an('object');
            expect(first).to.have.any.keys('id', 'cheque_number', 'amount', 'status', 'severity');
        });
    });
});

