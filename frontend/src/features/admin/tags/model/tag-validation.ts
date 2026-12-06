import { normalizeTagName } from '@/core/format/text';
import { LIMITS, validateRequiredText } from '@/core/validation/validators';

export function validateTagName(value: string): string | undefined {
  return validateRequiredText(value, 'Tag name', LIMITS.tagNameMax);
}

export function normalizeTagInput(value: string): string {
  return normalizeTagName(value);
}
