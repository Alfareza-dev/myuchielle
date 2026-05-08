export function Header({ storeName }: { storeName: string }) {
  return (
    <header className="px-4 pt-4 pb-3">
      <h1 className="text-2xl font-extrabold text-primary tracking-tight">
        {storeName}
      </h1>
    </header>
  );
}
