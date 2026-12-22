// One place for the username rules, shared by the profile routes and the suggestions.

// 3 to 30 characters: letters, numbers, dots and underscores.
// Must start and end with a letter or number.
export const USERNAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_.]{1,28}[a-zA-Z0-9]$/;

// Names that would let someone pose as the group or the admin.
const RESERVED = new Set([
  'rg000',
  'admin',
  'administrator',
  'root',
  'support',
  'help',
  'staff',
  'moderator',
  'rutta',
  'ruttagroup',
  'hayagroup',
  'hayafeeds',
  'hayastructures',
  'merakiranch',
  'cloudmore',
  'mruniverse',
  'art4u',
]);

// Dots and underscores are ignored, so "r.g.000" and "rutta_group" are blocked too.
export function isReservedUsername(username: string): boolean {
  return RESERVED.has(username.toLowerCase().replace(/[._]/g, ''));
}