const success = (res, data = null, statusCode = 200, meta = null) => {
  const payload = { success: true, data };
  if (meta) payload.meta = meta;
  return res.status(statusCode).json(payload);
};

const error = (res, message = 'Internal Server Error', statusCode = 500, code = null) => {
  return res.status(statusCode).json({
    success: false,
    error: { message, ...(code && { code }) },
  });
};

module.exports = { success, error };
