export type CustomerStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'CLOSED';

export interface CustomerAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CustomerProfile {
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth: string;
  email?: string;
  phone: string;
  address: CustomerAddress;
}

export interface Customer {
  customerId: string;
  customerNumber: string;
  profile: CustomerProfile;
  status: CustomerStatus;
  createdAt: Date;
  updatedAt: Date;
}
