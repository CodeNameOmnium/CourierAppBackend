import { Response, NextFunction } from "express";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";
import { CustomerSchema } from "../constants/Schemas";

class VerifyCustomer {
  // Existing static tokens array
  static tokens: { token: string; user: CustomerSchema }[] = [];

  // Rate limiting data structure
  private static customerRequestLogs: Map<string, number[]> = new Map();

  // Existing methods (addToken, removeToken, getToken) remain the same...

  static addToken(token: string, user: CustomerSchema) {
    VerifyCustomer.tokens = VerifyCustomer.tokens.filter(
      (t) => t.token !== token
    );
    VerifyCustomer.tokens.unshift({ token, user });
    if (VerifyCustomer.tokens.length > 20) {
      VerifyCustomer.tokens.shift();
    }
  }

  static removeToken(token: string) {
    VerifyCustomer.tokens = VerifyCustomer.tokens.filter(
      (t) => t.token !== token
    );
  }

  static getToken(token: string) {
    if (!token) return null;
    return VerifyCustomer.tokens.find((t) => t.token === token);
  }

  // New method to check and enforce rate limiting
  static checkRateLimit(userId: string): boolean {
    const now = Date.now();
    const oneMinuteAgo = now - 60000; // 1 minute in milliseconds

    // Get or initialize request log for this user
    const userRequests = this.customerRequestLogs.get(userId) || [];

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
    this.customerRequestLogs.set(userId, recentRequests);

    return true;
  }

  static async verifyToken(token: string, userId: string): Promise<boolean> {
    // First, check rate limiting
    if (!this.checkRateLimit(userId)) {
      return false; // Rate limit exceeded
    }

    const tokenData = VerifyCustomer.getToken(token);

    if (tokenData?.user?.role === UserRoles.CUSTOMER) {
      if (tokenData.user.approved) {
        return true;
      } else {
        return false;
      }
    }

    const user = await UserService.getUser(userId);
    if (user?.role === UserRoles.CUSTOMER) {
      if (user.approved) {
        //@ts-ignore
        VerifyCustomer.addToken(token, user);
        return true;
      } else {
        return false;
      }
    }
    return false;
  }
}

const verifyCustomer = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const verified = await VerifyCustomer.verifyToken(
      req.headers.authorization?.split(" ")[1],
      req.user.user_id
    );
    if (verified) {
      next();
    } else {
      console.log(
        "Rate limit exceeded or user is not an approved Customer",
        req?.user?.user_id,
        "Maximum 10 requests allowed per minute"
      );
      return res.status(429).json({
        error: "Rate limit exceeded or user is not an approved customer",
        message: "Maximum 10 requests allowed per minute",
      });
    }
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(401).json({
      error: "User is not a approved customer",
      message: "Authentication failed",
    });
  }
};

export default verifyCustomer;
