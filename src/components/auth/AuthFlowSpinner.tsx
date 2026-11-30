import { Spinner } from "@/components/ui/spinner";

export function AuthFlowSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-fill px-4">
      <Spinner size={32} />
    </div>
  );
}
