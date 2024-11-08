import { DeliveryStatusEnum } from "./StatusConstants";
import { UserRoles } from "./UserRoles";

export interface DeliverySchema {
  id: string;
  address: string;
  customer: any;
  courier: any;
  detail: string;
  status: DeliveryStatusEnum;
  title: string;
  receiverName: string;
  receiverPhone: string;
  createdAt: any;
  deliveredAt?: any;
  searchParam?: string;
  history: {
    status: DeliveryStatusEnum;
    createdAt: any;
    courier?: {
      uid: string;
      fullname: string;
      location: {
        latitude: number;
        longitude: number;
      };
    };
    customer?: CustomerSchema;
  }[];
}

export interface UserSchema {
  uid: string;
  email: string;
  phone: string;
  role: UserRoles;
  createdAt?: any;
  searchParam?: string;
}

export interface CourierSchema extends UserSchema {
  fullname: string;
  role: UserRoles.COURIER;
  approved: boolean;
  assignability: boolean;
  lastStatusUpdated: any;
  deliveries: any[];
  location?: {
    latitude: number;
    longitude: number;
    lastUpdated: any;
  };
}

export interface CustomerSchema extends UserSchema {
  companyName: string;
  role: UserRoles.CUSTOMER;
  address: string;
  approved: boolean;
}

export interface AdminSchema extends UserSchema {
  role: UserRoles.ADMIN;
}

export interface DeliveryRequestSchema extends Request {
  address: string;
  detail: string;
  title: string;
  receiverName: string;
  receiverPhone: string;
}

export interface UserRequestSchema extends Request {
  email: string;
  password: string;
  phone: string;
  role: UserRoles;
}

export interface CourierRequestSchema extends UserRequestSchema {
  fullname: string;
  role: UserRoles.COURIER;
}

export interface CustomerRequestSchema extends UserRequestSchema {
  companyName: string;
  address: string;
  role: UserRoles.CUSTOMER;
}

export interface AdminRequestSchema extends UserRequestSchema {
  role: UserRoles.ADMIN;
}
