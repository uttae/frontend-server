import type { ReactNode } from "react";

export function AuthModal({ closeAction, children }: { closeAction: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center bg-fill px-2.5 max-md:px-5 mobile:px-5">
      <div className="flex w-[503px] max-w-full flex-col gap-6 rounded-[24px] bg-fill-subtle pt-5 shadow-[0_1px_4px_rgba(0,0,0,0.05)] max-md:w-full mobile:w-full">
        <div className="flex justify-end px-6">{closeAction}</div>
        {children}
      </div>
    </div>
  );
}
