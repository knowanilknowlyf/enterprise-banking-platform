import { CustomerProfile } from './customer.types.js';

export function validateCustomerProfile(profile: CustomerProfile): void {
  if (!profile.firstName.trim()) {
    throw new Error('Customer first name is required.');
  }

  if (!profile.lastName.trim()) {
    throw new Error('Customer last name is required.');
  }

  const dateOfBirth = new Date(profile.dateOfBirth);

  if (Number.isNaN(dateOfBirth.getTime()) || dateOfBirth > new Date()) {
    throw new Error('Customer date of birth is invalid.');
  }

  if (!profile.phone.trim()) {
    throw new Error('Customer phone number is required.');
  }
}
