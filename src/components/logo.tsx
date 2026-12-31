import { RotateCw } from 'lucide-react'

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-foreground">
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <RotateCw className="size-4" strokeWidth={2.5} aria-hidden />
      </span>
      <span className="text-base font-semibold tracking-tight">Recur</span>
    </span>
  )
}
