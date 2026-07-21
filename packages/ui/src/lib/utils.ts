import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

import type { ClassValue } from 'clsx'

/**
 * The shadcn class helper: conditional classes via `clsx`, then `tailwind-merge`
 * so a caller's `ps-0` actually beats a component's built-in `ps-4` instead of
 * both landing in the class list and the cascade deciding.
 */
export function cn(...inputs: Array<ClassValue>) {
  return twMerge(clsx(inputs))
}
