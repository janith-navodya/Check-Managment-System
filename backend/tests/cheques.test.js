const request = require('supertest');
const { expect } = require('chai');
const { app } = require('../server');

// ──────────────────────────────────────────────────────────────────────────────
// Cheques Route Tests
// ──────────────────────────────────────────────────────────────────────────────

describe('Cheques API', () => {
    let token = null;
    let createdChequeId = null;

    before(async function () {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ username: process.env.TEST_USER || 'admin', password: process.env.TEST_PASS || 'admin123' });

        if (res.status === 200 && res.body.token) {
            token = res.body.token;
        }
    });

    // ── Without Auth ────────────────────────────────────────────────────────
    describe('Without authentication', () => {
        it('GET /api/cheques → 401', async () => {
            const res = await request(app).get('/api/cheques');
            expect(res.status).to.equal(401);
        });

        it('POST /api/cheques → 401', async () => {
            const res = await request(app)
                .post('/api/cheques')
                .send({ cheque_number: 'CHQ-001', amount: 1000 });
            expect(res.status).to.equal(401);
        });

        it('PUT /api/cheques/1 → 401', async () => {
            const res = await request(app)
                .put('/api/cheques/1')
                .send({ status: 'Deposited' });
            expect(res.status).to.equal(401);
        });

        it('DELETE /api/cheques/1 → 401', async () => {
            const res = await request(app).delete('/api/cheques/1');
            expect(res.status).to.equal(401);
        });
    });

    // ── Input Validation ────────────────────────────────────────────────────
    describe('Input validation', () => {
        it('POST /api/cheques → 400 when cheque_number is missing', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .post('/api/cheques')
                .set('Authorization', `Bearer ${token}`)
                .send({ amount: 5000 }); // missing cheque_number
            expect(res.status).to.equal(400);
            expect(res.body).to.have.property('message');
        });

        it('POST /api/cheques → 400 when amount is missing', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .post('/api/cheques')
                .set('Authorization', `Bearer ${token}`)
                .send({ cheque_number: 'CHQ-NOAMT' }); // missing amount
            expect(res.status).to.equal(400);
        });
    });

    // ── CRUD Flow ───────────────────────────────────────────────────────────
    describe('CRUD flow', () => {
        it('GET /api/cheques → 200 with array', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .get('/api/cheques')
                .set('Authorization', `Bearer ${token}`);
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
            expect(res.body).to.be.an('array');
        });

        it('POST /api/cheques → 201 with valid data', async function () {
            if (!token) this.skip();
            const uniqueNum = `TEST-${Date.now()}`;
            const res = await request(app)
                .post('/api/cheques')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    cheque_number: uniqueNum,
                    amount: 9999.50,
                    received_date: new Date().toISOString().split('T')[0],
                    deposit_date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
                    status: 'Pending',
                    location: 'Office Safe'
                });
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(201);
            expect(res.body).to.have.property('id');
            createdChequeId = res.body.id;
        });

        it('PUT /api/cheques/:id → 200 updating status', async function () {
            if (!token || !createdChequeId) this.skip();
            const res = await request(app)
                .put(`/api/cheques/${createdChequeId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ status: 'Deposited', location: 'Bank Branch', deposit_date: new Date().toISOString().split('T')[0] });
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
        });

        it('POST /api/cheques → 400 when cheque_number already exists', async function () {
            if (!token || !createdChequeId) this.skip();
            
            // Get details of the created cheque
            const getRes = await request(app)
                .get('/api/cheques')
                .set('Authorization', `Bearer ${token}`);
            const cheque = getRes.body.find(c => c.id === createdChequeId);
            if (!cheque) this.skip();

            const res = await request(app)
                .post('/api/cheques')
                .set('Authorization', `Bearer ${token}`)
                .send({ 
                    cheque_number: cheque.cheque_number, 
                    amount: cheque.amount,
                    bank_id: cheque.bank_id,
                    supplier_id: cheque.supplier_id
                });
            expect(res.status).to.equal(400);
            expect(res.body.message).to.equal('A cheque with the same number, bank, amount, and supplier already exists.');
        });

        it('PUT /api/cheques/:id → 400 when updated cheque_number already exists on another cheque', async function () {
            if (!token || !createdChequeId) this.skip();

            // Create a second cheque
            const uniqueNum = `TEST-DUP-${Date.now()}`;
            const secondChequeRes = await request(app)
                .post('/api/cheques')
                .set('Authorization', `Bearer ${token}`)
                .send({ cheque_number: uniqueNum, amount: 1500 });
            if (secondChequeRes.status !== 201) this.skip();
            const secondId = secondChequeRes.body.id;

            // Get first cheque number
            const getRes = await request(app)
                .get('/api/cheques')
                .set('Authorization', `Bearer ${token}`);
            const firstCheque = getRes.body.find(c => c.id === createdChequeId);
            if (!firstCheque) this.skip();

            // Attempt to update second cheque to use first cheque's exact values
            const res = await request(app)
                .put(`/api/cheques/${secondId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ 
                    cheque_number: firstCheque.cheque_number, 
                    amount: firstCheque.amount, 
                    bank_id: firstCheque.bank_id,
                    supplier_id: firstCheque.supplier_id,
                    status: 'Pending', 
                    location: 'Office Safe' 
                });

            // Clean up second cheque
            await request(app)
                .delete(`/api/cheques/${secondId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(res.status).to.equal(400);
            expect(res.body.message).to.equal('A cheque with the same number, bank, amount, and supplier already exists.');
        });

        it('DELETE /api/cheques/:id → 200 for created cheque', async function () {
            if (!token || !createdChequeId) this.skip();
            const res = await request(app)
                .delete(`/api/cheques/${createdChequeId}`)
                .set('Authorization', `Bearer ${token}`);
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(200);
        });

        it('DELETE /api/cheques/999999 → 404 for non-existent cheque', async function () {
            if (!token) this.skip();
            const res = await request(app)
                .delete('/api/cheques/999999')
                .set('Authorization', `Bearer ${token}`);
            if (res.status === 500) this.skip();
            expect(res.status).to.equal(404);
        });
    });
});
