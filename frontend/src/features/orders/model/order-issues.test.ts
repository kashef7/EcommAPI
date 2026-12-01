import { describe, expect, it } from 'vitest';
import { formatOrderIssueHeading, parseOrderValidationIssues } from './order-issues';

describe('order-issues model', () => {
  it('parses all structured issue types and resolves requestedQuantity from preview items', () => {
    const parsed = parseOrderValidationIssues(
      {
        issues: [
          {
            variantId: 'v1',
            productName: 'T-Shirt',
            variantLabel: 'Size: Large',
            issueTypes: ['InsufficientStock', 'PriceChanged'],
            messages: ['Stock changed', 'Price changed'],
            oldPrice: 350,
            newPrice: 400,
            availableQuantity: 2,
          },
          {
            variantId: 'v2',
            productName: 'Brass Pen',
            variantLabel: '',
            issueTypes: ['OutOfStock'],
            messages: ['Out of stock'],
          },
          {
            variantId: 'v3',
            productName: 'Archival Ink',
            variantLabel: '',
            issueTypes: ['Unavailable'],
            messages: ['Unavailable'],
          },
        ],
      },
      [{ productName: 'T-Shirt', variantLabel: 'Size: Large', quantity: 5 }],
    );

    expect(parsed).toEqual([
      {
        key: 'v1',
        productName: 'T-Shirt',
        variantLabel: 'Size: Large',
        details: [
          { kind: 'insufficient-stock', availableQuantity: 2, requestedQuantity: 5 },
          { kind: 'price-changed', oldPrice: 350, newPrice: 400 },
        ],
      },
      {
        key: 'v2',
        productName: 'Brass Pen',
        variantLabel: '',
        details: [{ kind: 'out-of-stock' }],
      },
      {
        key: 'v3',
        productName: 'Archival Ink',
        variantLabel: '',
        details: [{ kind: 'unavailable' }],
      },
    ]);
  });

  it('returns null on missing or malformed issues payloads without throwing', () => {
    expect(parseOrderValidationIssues({})).toBeNull();
    expect(parseOrderValidationIssues({ issues: 'not-an-array' })).toBeNull();
    expect(parseOrderValidationIssues({ issues: [] })).toBeNull();
    expect(parseOrderValidationIssues({ issues: [null, 42, { productName: '' }] })).toBeNull();
  });

  it('omits empty parentheses when variantLabel is blank', () => {
    expect(formatOrderIssueHeading('Brass Pen', '')).toBe('Brass Pen');
    expect(formatOrderIssueHeading('Brass Pen', '   ')).toBe('Brass Pen');
    expect(formatOrderIssueHeading('T-Shirt', 'Size: Large')).toBe('T-Shirt (Size: Large)');
  });
});
