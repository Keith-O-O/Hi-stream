import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.SESSION_SECRET ?? "histream-dev-secret";

export interface JwtPayload {
  userId: number;
  email: string;
  activeProfileId?: number;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}
