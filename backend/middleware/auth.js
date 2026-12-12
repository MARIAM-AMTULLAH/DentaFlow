const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dentaflow-dev-secret-change-me";

// Verifies the Bearer token and attaches the user to req.user
function authenticate(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({ message: "Authentication required. Please log in." });
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (error) {
        return res.status(401).json({ message: "Session expired. Please log in again." });
    }
}

// Role based access control (enforced on the API, not only in the UI)
function authorize(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Access denied. You do not have permission for this action."
            });
        }
        next();
    };
}

// Allows everyone to read, but only the given roles to change data
function writeAccess(...roles) {
    return (req, res, next) => {
        if (req.method === "GET") return next();
        return authorize(...roles)(req, res, next);
    };
}

module.exports = { authenticate, authorize, writeAccess, JWT_SECRET };
