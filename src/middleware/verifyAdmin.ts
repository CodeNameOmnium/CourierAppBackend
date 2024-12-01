import { Request, Response, NextFunction } from "express";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";
import { AdminSchema } from "../constants/Schemas";

class VerifyAdmin {
  static tokens: { token: string; user: AdminSchema }[] = [];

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

  static async verifyToken(token: string, userId: string): Promise<boolean> {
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
  const verified = await VerifyAdmin.verifyToken(
    req.headers.authorization?.split(" ")[1],
    req.user.user_id
  );
  if (verified) {
    next();
  } else {
    return res.status(401).json({ error: "User is not a Admin" });
  }
};
export default verifyAdmin;
