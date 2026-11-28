/**
 * tests/hooks.js
 * Mocha root hooks – start the server once before all tests
 * and close it once after all tests complete.
 *
 * Loaded automatically because .mocharc.yml references require: ['./tests/hooks.js']
 */

const { app } = require('../server');
const http = require('http');

let sharedServer;

exports.mochaHooks = {
    async beforeAll() {
        await new Promise((resolve) => {
            // Start on a random available port to avoid conflicts
            sharedServer = app.listen(0, () => {
                // Patch supertest to use this server
                process.env._TEST_PORT = sharedServer.address().port;
                resolve();
            });
        });
    },

    async afterAll() {
        await new Promise((resolve, reject) => {
            if (!sharedServer || !sharedServer.listening) return resolve();
            sharedServer.close((err) => {
                if (err) reject(err);
                else resolve();
            });
        });
    }
};
