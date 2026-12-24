import type { Customer } from '../domain/customer.types.js';
import type {
  CreateCustomerRecord,
  CustomerRepository,
} from '../application/customer.repository.js';
import { DuplicateCustomerError } from '../application/customer.error.js';
import { CustomerModel } from './customer.schema.js';

function isDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false;
  }

  return error.code === 11000;
}

function toCustomer(document: { toObject(): Record<string, unknown> }): Customer {
  const record = document.toObject();

  const profile = record.profile as Customer['profile'];

  return {
    customerId: record.customerId as string,
    customerNumber: record.customerNumber as string,
    profile: {
      ...profile,
      dateOfBirth: new Date(profile.dateOfBirth).toISOString().slice(0, 10),
    },
    status: record.status as Customer['status'],
    createdAt: record.createdAt as Date,
    updatedAt: record.updatedAt as Date,
  };
}

export class MongoCustomerRepository implements CustomerRepository {
  async create(customer: CreateCustomerRecord): Promise<Customer> {
    try {
      const document = await CustomerModel.create(customer);
      return toCustomer(document);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new DuplicateCustomerError();
      }

      throw error;
    }
  }

  async findById(customerId: string): Promise<Customer | null> {
    const document = await CustomerModel.findOne({
      customerId,
    }).exec();

    return document ? toCustomer(document) : null;
  }

  async findByNumber(customerNumber: string): Promise<Customer | null> {
    const document = await CustomerModel.findOne({
      customerNumber,
    }).exec();

    return document ? toCustomer(document) : null;
  }
}
