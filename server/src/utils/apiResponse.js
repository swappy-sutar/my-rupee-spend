import { HTTP_STATUS } from '../constants/httpStatus.js';

export function sendSuccess(res, { statusCode = HTTP_STATUS.OK, message = 'Success', data = null, meta = null } = {}) {
  const payload = {
    success: true,
    message,
    data,
  };

  if (meta !== null) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}

export function sendCreated(res, { message = 'Created successfully', data = null } = {}) {
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message,
    data,
  });
}
