/**
 * shadcn/ui components, owned in-repo (spec §7).
 *
 * `src/components/ui/` is generated — it is the output of `shadcn add`, pinned
 * to the `radix-vega` preset with `rtl: true` (see `components.json`), which is
 * why those files already use logical properties (`ps/pe`, `ms/me`,
 * `inline-start/inline-end`) rather than physical ones. Re-run `shadcn add
 * <name> -o` to update one rather than hand-editing it.
 *
 * Two standing rules for anything hand-written alongside them:
 *  - logical properties only — the shell is RTL as often as LTR (spec §9);
 *  - `dir="auto"` on any component that renders user text, so a Hebrew bio in an
 *    English UI still resolves right-to-left. `UserText` is that component.
 *
 * This barrel exports only what the app uses today. The other ~55 generated
 * components are importable but stay out of the barrel until a screen adopts
 * one, so the app's bundle is not the whole library.
 */

export { Alert, AlertDescription, AlertTitle } from './components/ui/alert'

export { Button, buttonVariants } from './components/ui/button'

export { Checkbox } from './components/ui/checkbox'

export {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from './components/ui/combobox'

export { Input } from './components/ui/input'

export { Label } from './components/ui/label'

export { Textarea } from './components/ui/textarea'

export {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './components/ui/sheet'

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './components/ui/dropdown-menu'

// From the generated set rather than `@radix-ui/react-direction`: every other
// component reads direction from the unified `radix-ui` package, and Radix
// context is instance-scoped — two copies would not see each other.
export { DirectionProvider, useDirection } from './components/ui/direction'

export { UserText } from './components/user-text'

// Icons come through this barrel rather than the app depending on lucide-react
// directly: it is this package's dependency, the generated components already
// import from it, and a second declaration in apps/web could drift to a version
// whose icon set no longer matches the one the components render.
export { MoonIcon, SunIcon } from 'lucide-react'

export { cn } from './lib/utils'
