export const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
export const PHONE_REGEX = /^[+\d][\d\s-]{6,18}$/;

export const validateEmail = (value) => {
  if (!value) return true;
  return EMAIL_REGEX.test(value.trim()) || 'Enter a valid email address';
};

export const validatePhone = (value) => {
  if (!value) return 'Phone number is required';
  return PHONE_REGEX.test(value.trim()) || 'Enter a valid phone number';
};
