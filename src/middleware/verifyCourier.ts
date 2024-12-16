import { Response, NextFunction } from "express";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";
import { CourierSchema } from "../constants/Schemas";
const COURIER_REQUEST_LIMIT = process.env.COURIER_REQUEST_LIMIT || "30";
console.log("COURIER_REQUEST_LIMIT : ", COURIER_REQUEST_LIMIT);

class VerifyCourier {
  // Existing static tokens array
  static tokens: { token: string; user: CourierSchema }[] = [];

  // Rate limiting data structure
  private static courierRequestLogs: Map<string, number[]> = new Map();

  // Existing methods (addToken, removeToken, getToken) remain the same...

  static addToken(token: string, user: CourierSchema) {
    VerifyCourier.tokens = VerifyCourier.tokens.filter(
      (t) => t.token !== token
    );
    VerifyCourier.tokens.unshift({ token, user });
    if (VerifyCourier.tokens.length > 20) {
      VerifyCourier.tokens.shift();
    }
  }

  static removeToken(token: string) {
    VerifyCourier.tokens = VerifyCourier.tokens.filter(
      (t) => t.token !== token
    );
  }

  static getToken(token: string) {
    if (!token) return null;
    return VerifyCourier.tokens.find((t) => t.token === token);
  }

  // New method to check and enforce rate limiting
  static checkRateLimit(userId: string): boolean {
    const now = Date.now();
    const oneMinuteAgo = now - 60000; // 1 minute in milliseconds

    // Get or initialize request log for this user
    const userRequests = this.courierRequestLogs.get(userId) || [];

    // Filter out requests older than 1 minute
    const recentRequests = userRequests.filter(
      (timestamp) => timestamp > oneMinuteAgo
    );

    // Check if number of recent requests exceeds limit
    if (recentRequests.length >= parseInt(COURIER_REQUEST_LIMIT)) {
      return false; // Rate limit exceeded
    }

    // Add current request timestamp
    recentRequests.push(now);
    this.courierRequestLogs.set(userId, recentRequests);

    return true;
  }

  static async verifyToken(token: string, userId: string): Promise<boolean> {
    // First, check rate limiting
    if (!this.checkRateLimit(userId)) {
      return false; // Rate limit exceeded
    }

    const tokenData = VerifyCourier.getToken(token);

    if (tokenData?.user?.role === UserRoles.COURIER) {
      if (tokenData.user.approved) {
        return true;
      } else {
        return false;
      }
    }

    const user = await UserService.getUser(userId);
    if (user?.role === UserRoles.COURIER) {
      if (user.approved) {
        //@ts-ignore
        VerifyCourier.addToken(token, user);
        return true;
      } else {
        return false;
      }
    }

    return false;
  }
}

const verifyCourier = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const verified = await VerifyCourier.verifyToken(
      req.headers.authorization?.split(" ")[1],
      req.user.user_id
    );
    if (verified) {
      next();
    } else {
      console.log(
        "Rate limit exceeded or user is not an approved courier",
        req?.user?.user_id,
        "Maximum " + COURIER_REQUEST_LIMIT + " requests allowed per minute"
      );

      return res.status(429).json({
        error: "Rate limit exceeded or user is not an approved courier",
        message:
          "Maximum " + COURIER_REQUEST_LIMIT + " requests allowed per minute",
      });
    }
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(401).json({
      error: "User is not a approved courier",
      message: "Authentication failed",
    });
  }
};

export default verifyCourier;
