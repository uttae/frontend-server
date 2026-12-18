"use client";

import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { cva, type VariantProps } from "class-variance-authority";
import { createContext, use, useMemo, type ComponentProps, type TouchEvent } from "react";

import { CloseIcon } from "@/assets/icons";
import { cn } from "@/lib/utils";

const SWIPE_IGNORE_TARGETS =
  "button, input, textarea, select, a, label, [role='button'], [role='checkbox'], [role='switch'], [role='radio'], [contenteditable='true']";

function ignoreSwipeOnControl(event: TouchEvent<HTMLDivElement>) {
  if (!(event.target instanceof Element)) return;
  event.target.closest(SWIPE_IGNORE_TARGETS)?.setAttribute("data-base-ui-swipe-ignore", "");
}

const DrawerOptionsContext = createContext({ closeDisabled: false, nonModal: false, snaps: false });
const DrawerCloseLabelContext = createContext("닫기");

type DrawerSnapPoint = DrawerPrimitive.Root.SnapPoint;

type DrawerProps = Omit<
  DrawerPrimitive.Root.Props,
  "swipeDirection" | "defaultSnapPoint" | "snapToSequentialPoints"
> & {
  closeDisabled?: boolean;
};

function Drawer({
  closeDisabled = false,
  modal = true,
  snapPoints,
  onOpenChange,
  onSnapPointChange,
  ...props
}: Readonly<DrawerProps>) {
  const lowestSnapPoint = snapPoints?.[0];
  const snaps = lowestSnapPoint !== undefined;
  const options = useMemo(() => ({ closeDisabled, nonModal: modal === false, snaps }), [closeDisabled, modal, snaps]);
  return (
    <DrawerOptionsContext value={options}>
      <DrawerPrimitive.Root
        modal={modal}
        snapPoints={snapPoints}
        onOpenChange={(open, eventDetails) => {
          const isEscapeUsedInside = eventDetails.reason === "escape-key" && eventDetails.event.defaultPrevented;
          if (!open && (closeDisabled || isEscapeUsedInside)) {
            eventDetails.cancel();
            return;
          }
          onOpenChange?.(open, eventDetails);
        }}
        onSnapPointChange={(snapPoint, eventDetails) => {
          if (snapPoint === null && closeDisabled && lowestSnapPoint !== undefined) {
            eventDetails.cancel();
            onSnapPointChange?.(lowestSnapPoint, eventDetails);
            return;
          }
          onSnapPointChange?.(snapPoint, eventDetails);
        }}
        {...props}
      />
    </DrawerOptionsContext>
  );
}

function DrawerTrigger(props: Readonly<DrawerPrimitive.Trigger.Props>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerClose({ disabled, ...props }: Readonly<DrawerPrimitive.Close.Props>) {
  const { closeDisabled } = use(DrawerOptionsContext);
  return <DrawerPrimitive.Close data-slot="drawer-close" disabled={closeDisabled || disabled} {...props} />;
}

const drawerPopupVariants = cva(
  "relative flex w-full flex-col rounded-t-[20px] bg-fill-elevate pb-[max(12px,env(safe-area-inset-bottom))] text-text outline-hidden [transform:translateY(calc(var(--drawer-snap-point-offset,0px)_+_var(--drawer-swipe-movement-y,0px)))] transition-transform duration-200 ease-[ease] after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-12 after:bg-fill-elevate data-swiping:select-none data-swiping:duration-0 data-starting-style:[transform:translateY(calc(100%+2px))] data-ending-style:[transform:translateY(calc(100%+2px))] data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*200ms)] data-ending-style:data-swiping:duration-[calc(var(--drawer-swipe-strength,1)*200ms)] motion-reduce:transition-none",
  {
    variants: {
      size: {
        auto: "max-h-[90dvh]",
        half: "h-[50dvh]",
        belowNav: "h-[calc(100dvh-68px)]",
        belowSafeArea: "h-[calc(100dvh-env(safe-area-inset-top,0px)-12px)]",
      },
    },
    defaultVariants: { size: "auto" },
  },
);

type DrawerContentProps = Omit<DrawerPrimitive.Popup.Props, "className"> &
  VariantProps<typeof drawerPopupVariants> & {
    closeLabel?: string;
    className?: string;
    container?: DrawerPrimitive.Portal.Props["container"];
  };

function DrawerContent({
  className,
  closeLabel = "닫기",
  size,
  container,
  children,
  onTouchStartCapture,
  ...props
}: Readonly<DrawerContentProps>) {
  const { closeDisabled, nonModal, snaps } = use(DrawerOptionsContext);
  return (
    <DrawerPrimitive.Portal data-slot="drawer-portal" container={container}>
      {nonModal ? null : (
        <DrawerPrimitive.Backdrop
          forceRender
          data-slot="drawer-overlay"
          className="fixed inset-0 z-50 min-h-dvh bg-[var(--gray-950)]/20 opacity-[calc(1-var(--drawer-swipe-progress,0))] data-swipe-dismiss:opacity-0"
        />
      )}
      <DrawerPrimitive.Viewport
        data-slot="drawer-viewport"
        className={cn(
          "fixed inset-x-0 top-0 flex flex-col justify-end",
          nonModal ? "pointer-events-none bottom-[var(--mobile-main-tabs-height,0px)] z-20" : "bottom-0 z-50",
        )}
      >
        <DrawerPrimitive.Popup
          data-slot="drawer-content"
          data-base-ui-swipe-ignore={closeDisabled && !snaps ? "" : undefined}
          onTouchStartCapture={(event) => {
            ignoreSwipeOnControl(event);
            onTouchStartCapture?.(event);
          }}
          className={cn(drawerPopupVariants({ size }), nonModal && "pointer-events-auto", className)}
          {...props}
        >
          <div aria-hidden data-slot="drawer-handle" className="flex shrink-0 justify-center pt-3 pb-1">
            <span className="h-1 w-9 rounded-full bg-border-subtle" />
          </div>
          <DrawerPrimitive.Content className="flex min-h-0 flex-1 flex-col gap-5">
            <DrawerCloseLabelContext value={closeLabel}>{children}</DrawerCloseLabelContext>
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPrimitive.Portal>
  );
}

function DrawerHeader({ className, children, ...props }: Readonly<ComponentProps<"div">>) {
  const closeLabel = use(DrawerCloseLabelContext);
  const { closeDisabled } = use(DrawerOptionsContext);
  return (
    <div
      data-slot="drawer-header"
      className={cn("grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-y-1 px-5 pt-2", className)}
      {...props}
    >
      {children}
      <DrawerPrimitive.Close
        data-slot="drawer-header-close"
        aria-label={closeLabel}
        disabled={closeDisabled}
        className="col-start-2 row-start-1 -m-2.5 grid size-11 shrink-0 place-items-center text-icon-subtle not-data-disabled:cursor-pointer focus-visible:outline-2 focus-visible:outline-primary data-disabled:text-icon-disabled"
      >
        <CloseIcon />
      </DrawerPrimitive.Close>
    </div>
  );
}

function DrawerTitle({
  className,
  ...props
}: Readonly<Omit<DrawerPrimitive.Title.Props, "className"> & { className?: string }>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn("truncate text-title-l text-text", className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: Readonly<Omit<DrawerPrimitive.Description.Props, "className"> & { className?: string }>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("col-span-full truncate text-caption-m-regular text-text-subtle", className)}
      {...props}
    />
  );
}

function DrawerBody({ className, ...props }: Readonly<ComponentProps<"div">>) {
  return (
    <div
      data-slot="drawer-body"
      className={cn("-my-1 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 py-1", className)}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: Readonly<ComponentProps<"div">>) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn("flex shrink-0 gap-2 px-4 py-3 *:min-w-0 *:flex-1", className)}
      {...props}
    />
  );
}

export type { DrawerSnapPoint };
export {
  Drawer,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
};
