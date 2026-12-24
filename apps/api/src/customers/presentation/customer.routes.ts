import { Router } from 'express';

import { validateBody } from '../../common/middleware/validation-request.middleware.js';
import { createCustomerSchema } from '../dto/create-customer.dto.js';
import type { createCustomerController } from './customer.controller.js';

type CustomerController = ReturnType<typeof createCustomerController>;

export function createCustomerRoutes(controller: CustomerController) {
  const router = Router();

  // Create a customer
  router.post('/', validateBody(createCustomerSchema), controller.createCustomer);

  // Find customer by customer number
  router.get('/number/:customerNumber', controller.getCustomerByNumber);

  // Find customer by internal customer ID
  router.get('/:customerId', controller.getCustomerById);

  return router;
}
