import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

import { interceptLeave } from "@/lib/leave-guard";

type GuardedLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "replace" | "scroll"> & {
  href: string;
};

export function GuardedLink({ href, ...props }: Readonly<GuardedLinkProps>) {
  const router = useRouter();
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        if (href === window.location.pathname + window.location.search) return;
        if (interceptLeave(() => router.push(href))) event.preventDefault();
      }}
    />
  );
}
