import { cn } from '../lib/utils'

import type { ElementType, ComponentPropsWithoutRef, ReactNode } from 'react'

type UserTextProps<TElement extends ElementType> = {
  as?: TElement
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<TElement>, 'as' | 'children' | 'dir'>

/**
 * Wraps text a *user* wrote — a Profile bio, a when-note, a Message body, a
 * display name — as opposed to text the app wrote.
 *
 * The whole point is `dir="auto"`, which the caller cannot override: the UI
 * language says nothing about the language of the content inside it. A Hebrew
 * bio on an English UI must still read right-to-left, and a Latin-script name in
 * a Hebrew thread must still read left-to-right. `text-start` then aligns each
 * string to its own resolved direction rather than the page's (spec §9).
 *
 * `dir` is written *after* the prop spread, not before: `Omit<…, 'dir'>` only
 * argues with TypeScript, and the polymorphic `as` gives that argument plenty of
 * ways to lose. The attribute order is what actually holds.
 *
 * Nothing renders user content yet — the entities land from ITA-21 on — but the
 * rule is cheaper to establish now than to retrofit across every screen.
 */
export function UserText<TElement extends ElementType = 'span'>({
  as,
  className,
  children,
  ...props
}: UserTextProps<TElement>) {
  const Component = as ?? 'span'

  return (
    <Component className={cn('text-start', className)} {...props} dir="auto">
      {children}
    </Component>
  )
}
