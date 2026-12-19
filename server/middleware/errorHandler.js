const errorHandler = (err, _req, res, _next) => {
  const isDuplicateKeyError = err.code === 11000;
  const isValidationError = err.name === 'ValidationError';
  const isCastError = err.name === 'CastError';
  const statusCode = isDuplicateKeyError
    ? 409
    : isValidationError || isCastError
      ? 400
      : err.statusCode || err.status || 500;
  let errors = Array.isArray(err.errors) ? err.errors : [];
  const duplicateField = Object.keys(err.keyPattern || {})[0];
  const duplicateMessage = duplicateField === 'email'
    ? 'Email is already registered'
    : 'A record with these values already exists';

  if (isDuplicateKeyError) {
    errors = [{
      field: duplicateField || 'record',
      message: duplicateMessage
    }];
  } else if (isValidationError) {
    errors = Object.values(err.errors).map(({ path, message }) => ({
      field: path,
      message
    }));
  } else if (isCastError) {
    errors = [{
      field: err.path,
      message: 'Invalid value'
    }];
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(err);
  }

  const message = statusCode === 500
    ? 'Internal server error'
    : isDuplicateKeyError
      ? duplicateField === 'email'
        ? 'An account with this email already exists'
        : 'A record with these values already exists'
      : err.message;

  res.status(statusCode).json({
    success: false,
    message,
    errors
  });
};

export default errorHandler;
