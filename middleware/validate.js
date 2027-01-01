import { HttpError } from "../lib/httpError.js";

// validate(schema) checks req.body before the controller runs,
// and replaces it with the cleaned version (trimmed, defaults filled in).
export const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body ?? {});
  if (error) throw new HttpError(400, error.details[0].message);
  req.body = value;
  next();
};

// Stops /posts/abc from reaching the database as a number.
export const numericId = (req, res, next, value) => {
  if (!/^\d{1,9}$/.test(value)) throw new HttpError(404, "Not found");
  next();
};
