const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');

test('verifyToken and role middlewares enforce 401/403 and load fresh DB role', async () => {
  const dbModulePath = require.resolve('../src/config/db');
  const originalDbModule = require.cache[dbModulePath];

  const fakeUserId = new ObjectId();
  const fakeUsers = [
    {
      _id: fakeUserId,
      name: 'Alex',
      email: 'alex@fixmate.io',
      role: 'technician', // DB role overrides stale JWT role
    },
  ];

  require.cache[dbModulePath] = {
    id: dbModulePath,
    filename: dbModulePath,
    loaded: true,
    exports: {
      getDb: async () => ({
        collection: (name) => ({
          findOne: async (query) => {
            if (name === 'users') {
              return fakeUsers.find((u) => u.email === query.email) || null;
            }
            return null;
          },
        }),
      }),
    },
  };

  delete require.cache[require.resolve('../src/middleware/auth')];
  const {
    verifyToken,
    verifyCustomer,
    verifyTechnician,
    verifyAdmin,
  } = require('../src/middleware/auth');
  const { jwtSecret } = require('../src/config/env');

  try {
    // 1. Missing token -> 401
    await new Promise((resolve) => {
      verifyToken({ headers: {} }, {}, (err) => {
        assert.equal(err.statusCode, 401);
        resolve();
      });
    });

    // 2. Invalid token -> 401
    await new Promise((resolve) => {
      verifyToken(
        { headers: { authorization: 'Bearer invalid.jwt.token' } },
        {},
        (err) => {
          assert.equal(err.statusCode, 401);
          resolve();
        }
      );
    });

    // 3. Valid token with stale role 'customer' -> DB has 'technician'
    const token = jwt.sign(
      { email: 'alex@fixmate.io', role: 'customer', name: 'Alex' },
      jwtSecret,
      { algorithm: 'HS256', expiresIn: '5m' }
    );
    const req = { headers: { authorization: `Bearer ${token}` } };
    await new Promise((resolve, reject) => {
      verifyToken(req, {}, (err) => (err ? reject(err) : resolve()));
    });
    assert.equal(req.user.role, 'technician');

    // 4. Role guards
    verifyTechnician(req, {}, (err) => assert.equal(err, undefined));
    verifyCustomer(req, {}, (err) => assert.equal(err.statusCode, 403));
    verifyAdmin(req, {}, (err) => assert.equal(err.statusCode, 403));
  } finally {
    if (originalDbModule) {
      require.cache[dbModulePath] = originalDbModule;
    } else {
      delete require.cache[dbModulePath];
    }
    delete require.cache[require.resolve('../src/middleware/auth')];
  }
});
