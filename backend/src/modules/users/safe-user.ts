import type { User } from '@prisma/client';

/** Remove do usuário os campos sensíveis (hash de senha e tokens). */
export function toSafeUser(user: User) {
  const {
    passwordHash: _passwordHash,
    resetPasswordToken: _resetPasswordToken,
    resetPasswordExpires: _resetPasswordExpires,
    emailChangeToken: _emailChangeToken,
    emailChangeExpires: _emailChangeExpires,
    ...safe
  } = user;
  return safe;
}
