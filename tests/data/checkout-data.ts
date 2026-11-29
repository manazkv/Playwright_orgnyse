export const INVALID_PHONES = [
  '0412 345',
  '0412 345 678 9012',
  'abcd efgh ij',
  '0412!345@678',
] as const;

export const VALID_PHONES = [
  '0412 345 678',
  '0412345678',
  '+61 412 345 678',
  '(02) 9999 9999',
] as const;

export const INVALID_EMAILS = [
  'alex.example.com',
  'alex@',
  '@example.com',
  'alex@example',
  'alex@@example.com',
  'alex..tester@example.com',
  '<script>@example.com',
] as const;

export const VALID_EMAILS = [
  'alex.tester@example.com',
  'alex.tester+qa01@example.com',
  'alex@mail.sub.example.com.au',
  'ALEX.TESTER@EXAMPLE.COM',
] as const;
