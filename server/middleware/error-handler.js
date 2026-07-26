const { getDb } = require('../database');

function errorHandler(err, req, res, next) {
  console.error('Error:', err.message);
  if (err.message.includes('FOREIGN KEY')) {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist',
      errors: [err.message]
    });
  }
  if (err.message.includes('CHECK constraint')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid status value',
      errors: [err.message]
    });
  }
  if (err.message.includes('UNIQUE constraint')) {
    return res.status(409).json({
      success: false,
      message: 'Duplicate record',
      errors: [err.message]
    });
  }
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    errors: [err.message]
  });
}

module.exports = { errorHandler };
