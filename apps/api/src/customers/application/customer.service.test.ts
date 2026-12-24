import { describe, expect, it, vi } from 'vitest';

import type { Customer } from '../domain/customer.types.js';

import type { CustomerRepository, CreateCustomerRecord } from './customer.repository.js';
import { CustomerService } from './customer.service.js';
const profile = {
  firstName: 'John',
  lastName: 'Williams',
  dateOfBirth: '1990-01-15',
  phone: '9876543210',
  address: {
    line1: '10 Main Street',
    city: 'Hyderabad',
    state: 'Telangana',
    postalCode: '500001',
    country: 'IN',
  },
};
describe('CustomerService', () => {
  it('should create a customer successfully', async () => {
    const now = new Date();

    const repository: CustomerRepository = {
      create: vi.fn(async (record: CreateCustomerRecord): Promise<Customer> => ({
        ...record,
        status: 'PENDING',
        createdAt: now,
        updatedAt: now,
      })),
      findById: vi.fn(async () => null),
      findByNumber: vi.fn(async () => null),
    };

    const service = new CustomerService(repository);

    const profile = {
      firstName: 'John',
      lastName: 'Williams',
      dateOfBirth: '1990-01-15',
      phone: '9876543210',
      address: {
        line1: '10 Main Street',
        city: 'Hyderabad',
        state: 'Telangana',
        postalCode: '500001',
        country: 'IN',
      },
    };

    const result = await service.createCustomer(profile);

    expect(result.customerId).toBeTruthy();
    expect(result.customerNumber).toMatch(/^CUST-/);
    expect(result.profile).toEqual(profile);
    expect(result.status).toBe('PENDING');

    expect(repository.create).toHaveBeenCalledOnce();
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: expect.any(String),
        customerNumber: expect.stringMatching(/^CUST-/),
        profile,
      }),
    );
  });
  it('should reject an invalid customer profile', async () => {
    const repository: CustomerRepository = {
      create: vi.fn(),
      findById: vi.fn(),
      findByNumber: vi.fn(),
    };

    const service = new CustomerService(repository);

    const invalidProfile = { ...profile, firstName: '' };

    await expect(service.createCustomer(invalidProfile)).rejects.toThrow(
      'Customer first name is required.',
    );

    expect(repository.create).not.toHaveBeenCalled();
  });
  it('should propagate repository errors', async () => {
    const repository: CustomerRepository = {
      create: vi.fn().mockRejectedValue(new Error('Database connection failed')),
      findById: vi.fn(),
      findByNumber: vi.fn(),
    };

    const service = new CustomerService(repository);

    await expect(service.createCustomer(profile)).rejects.toThrow('Database connection failed');

    expect(repository.create).toHaveBeenCalledOnce();
  });
});
