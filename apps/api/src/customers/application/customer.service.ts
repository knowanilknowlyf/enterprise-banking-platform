import { randomUUID } from 'node:crypto';

import type { Customer, CustomerProfile } from '../domain/customer.types.js';
import { validateCustomerProfile } from '../domain/customer.js';

import type { CustomerRepository, CreateCustomerRecord } from './customer.repository.js';

export class CustomerService {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async createCustomer(profile: CustomerProfile): Promise<Customer> {
    // 1. Enforce domain invariants.
    validateCustomerProfile(profile);

    // 2. Generate application-controlled identifiers.
    const customerId = randomUUID();
    const customerNumber = await this.generateCustomerNumber();

    // 3. Build the persistence input.
    const customer: CreateCustomerRecord = {
      customerId,
      customerNumber,
      profile,
    };

    // 4. Delegate persistence.
    return this.customerRepository.create(customer);
  }

  private async generateCustomerNumber(): Promise<string> {
    // Temporary implementation.
    // We'll replace this with a concurrency-safe generator.
    return `CUST-${Date.now()}-${randomUUID().slice(0, 8)}`;
  }

  async getCustomerById(customerId: string): Promise<Customer | null> {
    return this.customerRepository.findById(customerId);
  }

  async getCustomerByNumber(customerNumber: string): Promise<Customer | null> {
    return this.customerRepository.findByNumber(customerNumber);
  }
}
