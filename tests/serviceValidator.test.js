const test = require('node:test');
const assert = require('node:assert/strict');
const { AppError } = require('../src/utils/errors');
const { validateServicePayload } = require('../src/utils/serviceValidator');

test('validateServicePayload accepts valid service payload', () => {
  assert.doesNotThrow(() =>
    validateServicePayload({
      title: 'AC Deep Cleaning',
      category: 'AC',
      description: 'Full indoor and outdoor coil cleaning and pressure check.',
      image: 'https://example.com/ac.jpg',
      basePrice: 79,
      estimatedDuration: '1.5 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'North Austin',
    })
  );
});

test('validateServicePayload rejects negative basePrice and invalid category', () => {
  assert.throws(
    () =>
      validateServicePayload({
        title: 'AC Clean',
        category: 'Unknown',
        description: 'Short',
        image: '',
        basePrice: -10,
        estimatedDuration: '1 hour',
        serviceMode: 'Home Visit',
        serviceArea: 'Austin',
      }),
    (err) => err instanceof AppError && err.statusCode === 400
  );
});
