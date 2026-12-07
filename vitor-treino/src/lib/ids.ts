import { nanoid } from "nanoid";

export function id(prefix?: string) {
  return prefix ? `${prefix}_${nanoid(12)}` : nanoid(16);
}

export function inviteCode() {
  return nanoid(8).toUpperCase();
}
