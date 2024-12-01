// middleware/verifyCustomer.ts
import { Response, NextFunction } from "express";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";
import { CustomerSchema } from "../constants/Schemas";

class VerifyCustomer {
  static tokens: { token: string; user: CustomerSchema }[] = [];

  static addToken(token: string, user: CustomerSchema) {
    VerifyCustomer.tokens = VerifyCustomer.tokens.filter(
      (t) => t.token !== token
    );
    VerifyCustomer.tokens.unshift({ token, user });
    if (VerifyCustomer.tokens.length > 20) {
      // Remove the oldest token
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

  static async verifyToken(token: string, userId: string): Promise<boolean> {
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
      return res.status(401).json({ error: "User is not a approved customer" });
    }
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(401).json({ error: "User is not a approved customer" });
  }
};

export default verifyCustomer;
