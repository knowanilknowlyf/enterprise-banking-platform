import { Schema, model } from 'mongoose';

const customerAddressSchema = new Schema(
  {
    line1: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    line2: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    country: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 2,
      maxlength: 2,
    },
  },
  {
    _id: false,
    id: false,
  },
);

const customerProfileSchema = new Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    middleName: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    address: {
      type: customerAddressSchema,
      required: true,
    },
  },
  {
    _id: false,
    id: false,
  },
);

export const customerSchema = new Schema(
  {
    customerId: {
      type: String,
      required: true,
      immutable: true,
    },
    customerNumber: {
      type: String,
      required: true,
      immutable: true,
    },
    profile: {
      type: customerProfileSchema,
      required: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'ACTIVE', 'SUSPENDED', 'CLOSED'],
      default: 'PENDING',
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'customers',
    strict: 'throw',
    optimisticConcurrency: true,
  },
);

// Unique identity constraints.
customerSchema.index({ customerId: 1 }, { unique: true, name: 'uq_customer_id' });

customerSchema.index({ customerNumber: 1 }, { unique: true, name: 'uq_customer_number' });

export const CustomerModel = model('Customer', customerSchema);
