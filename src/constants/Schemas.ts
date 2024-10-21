import { DeliveryStatusEnum } from "./StatusConstants";
import { UserRoles } from "./UserRoles";

export interface DeliverySchema extends Request {
  id: string;
  address: string;
  customer?: any;
  courier?: any;
  detail?: string;
  status: DeliveryStatusEnum;
  title: string;
  receiverName: string;
  receiverPhone: string;
  createdAt?: any;
}

export interface UserSchema extends Request {
  uid: string;
  email: string;
  password?: string;
  phone: string;
  role: UserRoles;
  createdAt?: any;
}

export interface CourierSchema extends UserSchema {
  fullname: string;
  role: UserRoles.COURIER;
  approved: boolean;
  assignable?: boolean;
  lastStatusUpdated?: any;
  deliveries: DeliverySchema[];
  location?: {
    latitude: number;
    longitude: number;
    lastUpdated: any;
  };
}

export interface CustomerSchema extends UserSchema {
  brand: string;
  role: UserRoles.CUSTOMER;
  address: string;
}

export interface AdminSchema extends UserSchema {
  role: UserRoles.ADMIN;
}
