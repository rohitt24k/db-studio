import { config } from "dotenv";
config();

export const PORT = process.env.PORT || 4000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

// Legacy exports kept for backward compatibility with existing auth utilities
export const MONGO_URI = process.env.MONGO_URI || "";
export const SALT_ROUNDS = 10;
export const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
export const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "your-refresh-secret";
