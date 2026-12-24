import type { Customer } from '../domain/customer.types.js';

export type CreateCustomerRecord = Pick<Customer, 'customerId' | 'customerNumber' | 'profile'>;

export interface CustomerRepository {
  create(customer: CreateCustomerRecord): Promise<Customer>;

  findById(customerId: string): Promise<Customer | null>;

  findByNumber(customerNumber: string): Promise<Customer | null>;
}
