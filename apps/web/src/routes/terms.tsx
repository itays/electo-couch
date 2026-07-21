import { createFileRoute } from '@tanstack/react-router'

import { LegalStub } from '#/components/legal-stub'

export const Route = createFileRoute('/terms')({
  component: () => <LegalStub document="terms" />,
})
