// Must be registered after all routes. Express knows it handles errors
// because it takes four parameters.
const errorHandling = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  // Our own bugs are logged in full, but readers never see the details.
  if (status === 500) console.error(err);
  res.status(status).json({
    status,
    message: status === 500 ? "Something went wrong on the server" : err.message,
    data: null,
  });
};

export default errorHandling;
