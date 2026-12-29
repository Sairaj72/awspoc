export type ValidationErrors<T extends string = string> = Partial<Record<T, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export interface PasswordStrength {
  score: number; // 0 to 4
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    length: boolean;
    upper: boolean;
    number: boolean;
    special: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const label: PasswordStrength['label'] =
    score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  return { score, label, checks };
}

export function validateLogin(input: {
  email: string;
  password: string;
}): ValidationErrors<'email' | 'password'> {
  const errors: ValidationErrors<'email' | 'password'> = {};
  if (!input.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!input.password) {
    errors.password = 'Password is required.';
  } else if (input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return errors;
}

export function validateSignup(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}): ValidationErrors<'fullName' | 'email' | 'password' | 'confirmPassword' | 'acceptedTerms'> {
  const errors: ValidationErrors<
    'fullName' | 'email' | 'password' | 'confirmPassword' | 'acceptedTerms'
  > = {};
  if (!input.fullName.trim()) {
    errors.fullName = 'Full name is required.';
  } else if (input.fullName.trim().length < 2) {
    errors.fullName = 'Enter at least 2 characters.';
  }
  if (!input.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  const strength = evaluatePasswordStrength(input.password);
  if (!input.password) {
    errors.password = 'Password is required.';
  } else if (!strength.checks.length) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (strength.score < 2) {
    errors.password = 'Add uppercase letters, numbers, or symbols.';
  }
  if (!input.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  if (!input.acceptedTerms) {
    errors.acceptedTerms = 'You must accept the terms to continue.';
  }
  return errors;
}

export function validateTicketForm(input: {
  title: string;
  description: string;
  category: string;
  priority: string;
}): ValidationErrors<'title' | 'description' | 'category' | 'priority'> {
  const errors: ValidationErrors<'title' | 'description' | 'category' | 'priority'> = {};
  if (!input.title.trim()) {
    errors.title = 'Ticket title is required.';
  } else if (input.title.trim().length < 5) {
    errors.title = 'Title must be at least 5 characters.';
  } else if (input.title.trim().length > 140) {
    errors.title = 'Title must be 140 characters or fewer.';
  }
  if (!input.description.trim()) {
    errors.description = 'Description is required.';
  } else if (input.description.trim().length < 15) {
    errors.description = 'Provide at least 15 characters of context.';
  }
  if (!input.category) {
    errors.category = 'Select a category.';
  }
  if (!input.priority) {
    errors.priority = 'Select a priority level.';
  }
  return errors;
}

export function validateProfileForm(input: {
  fullName: string;
  department: string;
  jobTitle: string;
}): ValidationErrors<'fullName' | 'department' | 'jobTitle'> {
  const errors: ValidationErrors<'fullName' | 'department' | 'jobTitle'> = {};
  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }
  if (!input.department.trim()) {
    errors.department = 'Department is required.';
  }
  if (!input.jobTitle.trim()) {
    errors.jobTitle = 'Job title is required.';
  }
  return errors;
}

export function validateResetPassword(input: {
  password: string;
  confirmPassword: string;
}): ValidationErrors<'password' | 'confirmPassword'> {
  const errors: ValidationErrors<'password' | 'confirmPassword'> = {};
  const strength = evaluatePasswordStrength(input.password);
  if (!input.password) {
    errors.password = 'New password is required.';
  } else if (!strength.checks.length) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (strength.score < 2) {
    errors.password = 'Include uppercase letters, numbers, or symbols.';
  }
  if (!input.confirmPassword) {
    errors.confirmPassword = 'Confirm your new password.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}
