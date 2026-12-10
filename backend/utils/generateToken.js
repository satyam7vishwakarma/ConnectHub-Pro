const jwt = require("jsonwebtoken");

const generateToken = (user) => {
  if (!user || !user._id) {
    throw new Error("Invalid user");
  }

  const tokenVersion = user.tokenVersion ?? 0;

  if (
    !Number.isSafeInteger(tokenVersion) ||
    tokenVersion < 0
  ) {
    throw new Error("Invalid token version");
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      ver: tokenVersion,
    },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
      issuer: "connecthub-pro",
      audience: "connecthub-client",
    }
  );
};

module.exports = generateToken;
