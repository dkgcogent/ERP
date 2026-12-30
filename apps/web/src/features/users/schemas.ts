import { z } from 'zod';

export const userDetailsSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the full name'),
  email: z.string().trim().email('Enter a valid email'),
  username: z
    .string()
    .trim()
    .regex(/^$|^[A-Za-z0-9._@/-]{3,100}$/, '3+ characters: letters, numbers and . _ @ / -')
    .optional(),
  mobile: z.string().trim().regex(/^$|^[0-9+\- ]{7,20}$/, 'Enter a valid mobile number').optional(),
});
export type UserDetails = z.infer<typeof userDetailsSchema>;

/** New users must have a mobile number. Older users may not have one, so editing them stays possible without it. */
export const newUserDetailsSchema = userDetailsSchema.extend({
  mobile: z.string().trim().min(1, 'Enter the mobile number').regex(/^[0-9]{10}$/, 'Enter a 10-digit mobile number'),
});

const required = (message: string) => z.string().trim().min(1, message);

/** Employee fields of the New user form. Same required fields as HRMS > Add employee; select values stay strings until submit. */
export const newEmployeeSchema = z
  .object({
    gender: required('Choose the gender'),
    dateOfBirth: required('Enter the date of birth').refine((d) => !d || new Date(d) < new Date(), 'Date of birth must be in the past'),
    joiningDate: required('Enter the joining date'),
    address: required('Enter the address').max(500, 'Address is too long'),
    city: required('Enter the city').max(100, 'City is too long'),
    state: required('Enter the state').max(100, 'State is too long'),
    pincode: z.string().trim().regex(/^[0-9]{6}$/, 'Enter a 6-digit pincode'),
    manpowerTypeId: required('Choose the manpower type'),
    departmentId: required('Choose the department'),
    designationId: required('Choose the designation'),
    workLocationId: required('Choose the work location'),
    shiftId: required('Choose the shift'),
  })
  .refine((e) => !e.dateOfBirth || !e.joiningDate || e.dateOfBirth < e.joiningDate, {
    path: ['joiningDate'],
    message: 'Joining date must be after the date of birth',
  });
export type NewEmployee = z.infer<typeof newEmployeeSchema>;

export const emptyEmployee: NewEmployee = {
  gender: '', dateOfBirth: '', joiningDate: '', address: '', city: '', state: '', pincode: '',
  manpowerTypeId: '', departmentId: '', designationId: '', workLocationId: '', shiftId: '',
};
