import { Request, Response, NextFunction } from "express";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";
import { AdminSchema } from "../constants/Schemas";

class VerifyAdmin {
  // Existing static tokens array
  static tokens: { token: string; user: AdminSchema }[] = [];

  // Rate limiting data structure
  private static adminRequestLogs: Map<string, number[]> = new Map();

  // Existing methods (addToken, removeToken, getToken) remain the same...

  static addToken(token: string, user: AdminSchema) {
    VerifyAdmin.tokens = VerifyAdmin.tokens.filter((t) => t.token !== token);
    VerifyAdmin.tokens.unshift({ token, user });
    if (VerifyAdmin.tokens.length > 20) {
      // Remove the oldest token
      VerifyAdmin.tokens.shift();
    }
  }

  static removeToken(token: string) {
    VerifyAdmin.tokens = VerifyAdmin.tokens.filter((t) => t.token !== token);
  }

  static getToken(token: string) {
    if (!token) return null;
    return VerifyAdmin.tokens.find((t) => t.token === token);
  }

  // New method to check and enforce rate limiting
  static checkRateLimit(userId: string): boolean {
    const now = Date.now();
    const oneMinuteAgo = now - 60000; // 1 minute in milliseconds

    // Get or initialize request log for this user
    const userRequests = this.adminRequestLogs.get(userId) || [];

    // Filter out requests older than 1 minute
    const recentRequests = userRequests.filter(
      (timestamp) => timestamp > oneMinuteAgo
    );

    // Check if number of recent requests exceeds limit
    if (recentRequests.length >= 10) {
      return false; // Rate limit exceeded
    }

    // Add current request timestamp
    recentRequests.push(now);
    this.adminRequestLogs.set(userId, recentRequests);

    return true;
  }

  static async verifyToken(token: string, userId: string): Promise<boolean> {
    // First, check rate limiting
    if (!this.checkRateLimit(userId)) {
      return false; // Rate limit exceeded
    }

    const tokenData = VerifyAdmin.getToken(token);

    if (tokenData?.user?.role === UserRoles.ADMIN) {
      return true;
    }

    const user = await UserService.getUser(userId);
    if (user?.role === UserRoles.ADMIN) {
      //@ts-ignore
      VerifyAdmin.addToken(token, user);
      return true;
    }

    return false;
  }
}

const verifyAdmin = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const verified = await VerifyAdmin.verifyToken(
      req.headers.authorization?.split(" ")[1],
      req.user.user_id
    );
    if (verified) {
      next();
    } else {
      console.log(
        "Rate limit exceeded  admin",
        req?.user?.user_id,
        "Maximum 10 requests allowed per minute"
      );
      return res.status(429).json({
        error: "Rate limit exceeded or user is not an Admin",
        message: "Maximum 10 requests allowed per minute",
      });
    }
  } catch (error) {
    console.error("Admin verification error:", error);
    return res.status(401).json({
      error: "User is not an Admin",
      message: "Authentication failed",
    });
  }
};

export default verifyAdmin;
