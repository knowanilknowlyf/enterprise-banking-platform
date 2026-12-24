import { MongoCustomerRepository } from './infrastructure/customer.repository.js';
import { CustomerService } from './application/customer.service.js';
import { createCustomerController } from './presentation/customer.controller.js';
import { createCustomerRoutes } from './presentation/customer.routes.js';

export function createCustomerModule() {
  // 1. Infrastructure implementation
  const customerRepository = new MongoCustomerRepository();

  // 2. Application service receives repository abstraction
  const customerService = new CustomerService(customerRepository);

  // 3. Controller receives application service
  const customerController = createCustomerController(customerService);

  // 4. Routes receive controller handlers
  return createCustomerRoutes(customerController);
}
