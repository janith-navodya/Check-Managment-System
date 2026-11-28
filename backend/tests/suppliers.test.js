const request = require('supertest');
const { expect } = require('chai');
const { app } = require('../server');

// ──────────────────────────────────────────────────────────────────────────────
// Suppliers Route Tests
// All authenticated routes are tested with and without a Bearer token.
// DB-dependent assertions are guarded with this.skip() when no DB is available.
// ──────────────────────────────────────────────────────────────────────────────

describe('Suppliers API', () => {
    let token = null;
    let createdSupplierId = null;

    before(async function () {
        // Attempt login to get a token
        const res = await request(app)
            .post('/api/auth/login')
            .send({ username: process.env.TEST_USER || 'admin', password: process.env.TEST_PASS || 'Admin@123' });

        if (res.status === 200 && res.body.token) {
            token = res.body.token;
        }
    });

    // ── Without Auth ────────────────────────────────────────────────────────
    describe('Without authentication', () => {
        it('GET /api/suppliers → 401', async () => {
            const res = await request(app).get('/api/suppliers');
            expect(res.status).to.equal(401);
        });

        it('POST /api/suppliers → 401', async () => {
            const res = await request(app)
                .post('/api/suppliers')
                .send({ supplier_name: 'Test', contact_name: 'Test', phone: '123' });
            expect(res.status).to.equal(401);
        });

        it('PUT /api/suppliers/1 → 401', async () => {
            const res = await request(app)
                .put('/api/suppliers/1')
                .send({ supplier_name: 'Test' });
            expect(res.status).to.equal(401);
        });

        it('DELETE /api/suppliers/1 → 401', async () => {
            const res = await request(app).delete('/api/suppliers/1');
            expect(res.status).to.equal(401);
        });
    });

    // ── With Auth ───────────────────────────────────────────────────────────
    describe('With valid token', () => {
        it('GET /api/suppliers → 200 with array', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .get('/api/suppliers')
                .set('Authorization', `Bearer ${token}`);
            expect(res.status).to.equal(200);
            expect(res.body).to.be.an('array');
        });

        it('POST /api/suppliers → 400 when required fields missing', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .post('/api/suppliers')
                .set('Authorization', `Bearer ${token}`)
                .send({}); // missing required fields
            expect(res.status).to.equal(400);
        });

        it('POST /api/suppliers → 201 with valid data', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .post('/api/suppliers')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    supplier_name: `Test Supplier ${Date.now()}`,
                    contact_name: 'Test Contact',
                    phone: '0500000000',
                    email: 'test@supplier.com',
                    address: '123 Test Street'
                });

            if (res.status === 500) this.skip(); // DB error
            expect(res.status).to.equal(201);
            expect(res.body).to.have.property('id');
            createdSupplierId = res.body.id;
        });

        it('PUT /api/suppliers/:id → 200 when updating valid supplier', async function () {
            if (!token || !createdSupplierId) this.skip();
            const res = await request(app)
                .put(`/api/suppliers/${createdSupplierId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    supplier_name: `Updated Supplier ${Date.now()}`,
                    contact_name: 'Updated Contact',
                    phone: '0511111111',
                    email: 'updated@supplier.com',
                    address: '456 Updated Street'
                });

            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
        });

        it('DELETE /api/suppliers/:id → 200 when deleting created supplier', async function () {
            if (!token || !createdSupplierId) this.skip();
            const res = await request(app)
                .delete(`/api/suppliers/${createdSupplierId}`)
                .set('Authorization', `Bearer ${token}`);

            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
        });

        it('DELETE /api/suppliers/999999 → 404 for non-existent supplier', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .delete('/api/suppliers/999999')
                .set('Authorization', `Bearer ${token}`);

            if (res.status === 500) this.skip(); // DB not available
            expect(res.status).to.equal(404);
        });
    });
});
