import { AppError } from '../../common/errors/app.error.js';

export class DuplicateCustomerError extends AppError {
  constructor(message = 'Customer identifier already exists.') {
    super(message, 409, 'DUPLICATE_CUSTOMER');
  }
}
