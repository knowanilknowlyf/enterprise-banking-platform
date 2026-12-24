import type { RequestHandler } from 'express';

import type { CustomerService } from '../application/customer.service.js';
import type { CustomerProfile } from '../domain/customer.types.js';
import type { CreateCustomerDto } from '../dto/create-customer.dto.js';

function toCustomerProfile(dto: CreateCustomerDto): CustomerProfile {
  return {
    firstName: dto.firstName,
    ...(dto.middleName !== undefined ? { middleName: dto.middleName } : {}),
    lastName: dto.lastName,
    dateOfBirth: dto.dateOfBirth,
    ...(dto.email !== undefined ? { email: dto.email } : {}),
    phone: dto.phone,
    address: {
      line1: dto.address.line1,
      ...(dto.address.line2 !== undefined ? { line2: dto.address.line2 } : {}),
      city: dto.address.city,
      state: dto.address.state,
      postalCode: dto.address.postalCode,
      country: dto.address.country,
    },
  };
}

export function createCustomerController(customerService: CustomerService) {
  const createCustomer: RequestHandler = async (_req, res) => {
    const dto = res.locals.validatedBody as CreateCustomerDto;
    const profile = toCustomerProfile(dto);

    const customer = await customerService.createCustomer(profile);

    res.status(201).json({
      success: true,
      message: 'Customer created successfully.',
      data: customer,
    });
  };

  const getCustomerById: RequestHandler = async (req, res) => {
    const customerId = req.params.customerId;

    if (typeof customerId !== 'string' || !customerId.trim()) {
      res.status(400).json({
        success: false,
        message: 'Invalid customer ID.',
      });
      return;
    }

    const customer = await customerService.getCustomerById(customerId);

    if (!customer) {
      res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: customer,
    });
  };

  const getCustomerByNumber: RequestHandler = async (req, res) => {
    const customerNumber = req.params.customerNumber;

    if (typeof customerNumber !== 'string' || !customerNumber.trim()) {
      res.status(400).json({
        success: false,
        message: 'Invalid customer number.',
      });
      return;
    }

    const customer = await customerService.getCustomerByNumber(customerNumber);

    if (!customer) {
      res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: customer,
    });
  };

  return {
    createCustomer,
    getCustomerById,
    getCustomerByNumber,
  };
}
