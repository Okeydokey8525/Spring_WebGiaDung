import { notFound } from 'next/navigation';
import { Container } from '@/components/ui';
import { pageInfo } from '@/lib/seo';
import { fetchPublicPolicies } from '../data/public-policies';
import { type PolicyKind, shopPolicies } from '../model/shop-policies';

export async function policyMetadata(kind: PolicyKind) {
  const policy = (await fetchPublicPolicies()).find((item) => item.kind === kind);
  const { title, href } = shopPolicies[kind];
  return policy ? pageInfo({ title, path: href }) : { title, robots: { index: false } };
}

export async function PolicyPage({ kind }: { kind: PolicyKind }) {
  const policy = (await fetchPublicPolicies()).find((item) => item.kind === kind);
  if (!policy) notFound();

  return (
    <Container className="py-10 sm:py-14">
      <article className="mx-auto max-w-3xl">
        <h1 className="font-editorial text-4xl font-extrabold text-[var(--color-brand)] sm:text-5xl">
          {shopPolicies[kind].title}
        </h1>
        <div className="mt-6 whitespace-pre-wrap break-words text-base leading-relaxed sm:text-lg">
          {policy.body}
        </div>
      </article>
    </Container>
  );
}
