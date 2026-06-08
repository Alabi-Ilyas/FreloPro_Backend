/**
 * Standardised API response helpers.
 * All responses follow: { success, message, data?, meta? }
 */

export const ok = (res, data = {}, message = "Success", statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, ...data });

export const created = (res, data = {}, message = "Created successfully") =>
  ok(res, data, message, 201);

export const noContent = (res) =>
  res.status(204).send();

export const badRequest = (res, message = "Bad request", errors = null) =>
  res.status(400).json({ success: false, message, ...(errors && { errors }) });

export const unauthorized = (res, message = "Unauthorized") =>
  res.status(401).json({ success: false, message });

export const forbidden = (res, message = "Forbidden") =>
  res.status(403).json({ success: false, message });

export const notFound = (res, message = "Resource not found") =>
  res.status(404).json({ success: false, message });

export const conflict = (res, message = "Conflict") =>
  res.status(409).json({ success: false, message });

export const serverError = (res, err) => {
  console.error(err);
  return res.status(500).json({
    success: false,
    message: "Internal server error",
    ...(process.env.NODE_ENV === "development" && { error: err.message }),
  });
};
