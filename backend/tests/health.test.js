const request = require('supertest');
const { expect } = require('chai');
const { app } = require('../server');

describe('Health Check API', () => {
    it('should return status OK', async () => {
        const res = await request(app).get('/api/health');
        expect(res.status).to.equal(200);
        expect(res.body).to.have.property('status', 'OK');
        expect(res.body).to.have.property('message', 'SCMTS API is running (SQLite)');
    });

    it('should return JSON content type', async () => {
        const res = await request(app).get('/api/health');
        expect(res.headers['content-type']).to.include('application/json');
    });
});
