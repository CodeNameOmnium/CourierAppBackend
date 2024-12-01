// middleware/verifyToken.ts
import { Response, NextFunction } from "express";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";
import { CourierSchema } from "../constants/Schemas";

class VerifyCourier {
  static tokens: { token: string; user: CourierSchema }[] = [];

  static addToken(token: string, user: CourierSchema) {
    VerifyCourier.tokens = VerifyCourier.tokens.filter(
      (t) => t.token !== token
    );
    VerifyCourier.tokens.unshift({ token, user });
    if (VerifyCourier.tokens.length > 20) {
      // Remove the oldest token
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

  static async verifyToken(token: string, userId: string): Promise<boolean> {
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
      return res.status(401).json({ error: "User is not a approved courier" });
    }
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(401).json({ error: "User is not a approved courier" });
  }
};

export default verifyCourier; // Change module export to ES6 syntax
