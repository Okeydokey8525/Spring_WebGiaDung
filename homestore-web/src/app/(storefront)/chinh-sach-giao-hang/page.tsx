import { PolicyPage, policyMetadata } from '@/features/shop/components/policy-page';

export const generateMetadata = () => policyMetadata('SHIPPING');

export default function ShippingPolicyPage() {
  return <PolicyPage kind="SHIPPING" />;
}
