// Every endpoint answers in the same shape.
export const respond = (res, status, message, data = null) =>
  res.status(status).json({ status, message, data });
