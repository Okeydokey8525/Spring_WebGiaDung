import { PolicyPage, policyMetadata } from '@/features/shop/components/policy-page';

export const generateMetadata = () => policyMetadata('RETURNS');

export default function ReturnsPolicyPage() {
  return <PolicyPage kind="RETURNS" />;
}
