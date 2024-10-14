import { DeliveryStatusEnum } from "./StatusConstants";
import { UserRoles } from "./UserRoles";

export interface DeliverySchema extends Request {
  id: string;
  name: string;
  address: string;
  customer?: any;
  courier?: UserSchema;
  detail: string;
  status: DeliveryStatusEnum;
  title: string;
  createdAt?: any;
}

export interface UserSchema extends Request {
  uid: string;
  fullname: string;
  email: string;
  password?: string;
  phone: string;
  approved: boolean;
  role: UserRoles;
  deliveryAssignable?: boolean;
  lastStatusUpdated?: any;
  createdDate?: any;
  location?: {
    latitude: number;
    longitude: number;
    lastUpdated: any;
  };
}
