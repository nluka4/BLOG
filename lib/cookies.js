export const readCookie = (req, name) => {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
};

// httpOnly: JavaScript can't read it. sameSite strict: other sites can't use it.
export const cookieOptions = (req, days) => ({
  httpOnly: true,
  sameSite: "strict",
  secure: req.secure,
  path: "/",
  maxAge: days * 24 * 60 * 60 * 1000,
});
