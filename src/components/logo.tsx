export function Logo() {
  return (
    <span className="flex items-center gap-2 text-foreground">
      <img
        src={`${import.meta.env.BASE_URL}icon.svg`}
        alt=""
        className="size-7"
        aria-hidden="true"
      />
      <span className="text-base font-semibold tracking-tight">Recur</span>
    </span>
  );
}
