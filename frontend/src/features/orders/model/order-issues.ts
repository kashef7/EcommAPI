export interface OrderPreviewItemLike {
  readonly productName: string;
  readonly variantLabel: string;
  readonly quantity: number;
}

export type ParsedIssueDetail =
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'out-of-stock' }
  | {
      readonly kind: 'insufficient-stock';
      readonly availableQuantity: number | null;
      readonly requestedQuantity: number | null;
    }
  | {
      readonly kind: 'price-changed';
      readonly oldPrice: number | null;
      readonly newPrice: number | null;
    }
  | { readonly kind: 'fallback'; readonly message: string };

export interface ParsedOrderValidationIssue {
  readonly key: string;
  readonly productName: string;
  readonly variantLabel: string;
  readonly details: readonly ParsedIssueDetail[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toFiniteNonNegativeInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return Math.floor(value);
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return value;
}

function findRequestedQuantity(
  productName: string,
  variantLabel: string,
  previewItems: readonly OrderPreviewItemLike[],
): number | null {
  const normalizedName = productName.trim().toLowerCase();
  const normalizedLabel = variantLabel.trim().toLowerCase();
  const matches = previewItems.filter(
    (item) =>
      item.productName.trim().toLowerCase() === normalizedName &&
      item.variantLabel.trim().toLowerCase() === normalizedLabel,
  );
  if (matches.length !== 1) {
    return null;
  }
  const matched = matches[0];
  return matched && Number.isFinite(matched.quantity) && matched.quantity > 0
    ? matched.quantity
    : null;
}

function readStringArray(value: unknown): readonly string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
    .map((entry) => entry.trim());
}

export function parseOrderValidationIssues(
  extensions: Readonly<Record<string, unknown>>,
  previewItems: readonly OrderPreviewItemLike[] = [],
): readonly ParsedOrderValidationIssue[] | null {
  const rawIssues = extensions['issues'];
  if (!Array.isArray(rawIssues) || rawIssues.length === 0) {
    return null;
  }

  const parsedItems: ParsedOrderValidationIssue[] = [];

  for (let index = 0; index < rawIssues.length; index += 1) {
    const rawItem = rawIssues[index];
    if (!isRecord(rawItem)) {
      continue;
    }

    const rawProductName = rawItem['productName'];
    if (typeof rawProductName !== 'string' || rawProductName.trim().length === 0) {
      continue;
    }

    const productName = rawProductName.trim();
    const rawVariantLabel = rawItem['variantLabel'];
    const variantLabel = typeof rawVariantLabel === 'string' ? rawVariantLabel.trim() : '';

    const rawVariantId = rawItem['variantId'];
    const key =
      typeof rawVariantId === 'string' && rawVariantId.trim().length > 0
        ? rawVariantId.trim()
        : `issue-${index}`;

    const issueTypes = readStringArray(rawItem['issueTypes']);
    const messages = readStringArray(rawItem['messages']);
    const availableQuantity = toFiniteNonNegativeInt(rawItem['availableQuantity']);
    const oldPrice = toFiniteNumber(rawItem['oldPrice']);
    const newPrice = toFiniteNumber(rawItem['newPrice']);

    const details: ParsedIssueDetail[] = [];

    for (const issueType of issueTypes) {
      switch (issueType) {
        case 'Unavailable':
          details.push({ kind: 'unavailable' });
          break;
        case 'OutOfStock':
          details.push({ kind: 'out-of-stock' });
          break;
        case 'InsufficientStock': {
          const requestedQuantity = findRequestedQuantity(productName, variantLabel, previewItems);
          details.push({
            kind: 'insufficient-stock',
            availableQuantity,
            requestedQuantity,
          });
          break;
        }
        case 'PriceChanged':
          details.push({
            kind: 'price-changed',
            oldPrice,
            newPrice,
          });
          break;
        default:
          break;
      }
    }

    if (details.length === 0) {
      for (const message of messages) {
        details.push({ kind: 'fallback', message });
      }
    }

    if (details.length === 0) {
      continue;
    }

    parsedItems.push({
      key,
      productName,
      variantLabel,
      details,
    });
  }

  return parsedItems.length > 0 ? parsedItems : null;
}

export function formatOrderIssueHeading(productName: string, variantLabel: string): string {
  const trimmedLabel = variantLabel.trim();
  return trimmedLabel.length > 0 ? `${productName} (${trimmedLabel})` : productName;
}
