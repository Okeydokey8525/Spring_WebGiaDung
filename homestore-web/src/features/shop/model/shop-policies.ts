export const shopPolicies = {
  SHIPPING: { href: '/chinh-sach-giao-hang', title: 'Chính sách giao hàng' },
  RETURNS: { href: '/chinh-sach-doi-tra', title: 'Chính sách đổi trả' },
} as const;

export type PolicyKind = keyof typeof shopPolicies;
export type PublishedPolicy = { kind: PolicyKind; body: string };
