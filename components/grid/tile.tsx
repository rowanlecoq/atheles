import clsx from "clsx";
import Image from "next/image";
import Label from "../label";

export function GridTileImage({
  isInteractive = true,
  active,
  label,
  ...props
}: {
  isInteractive?: boolean;
  active?: boolean;
  label?: {
    title: string;
    amount: string;
    currencyCode: string;
    position?: "bottom" | "center";
  };
} & React.ComponentProps<typeof Image>) {
  return (
    <div
      className={clsx(
        "group flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#1d1a12] via-brand-dark to-brand-dark transition-all duration-500 hover:shadow-[0_8px_40px_rgba(127,111,76,0.14),0_0_0_1px_rgba(127,111,76,0.07)]",
        {
          relative: label,
          "border-2 border-brand-gold": active,
        },
      )}
    >
      {props.src ? (
        <Image
          className={clsx("relative h-full w-full object-cover", {
            "transition duration-300 ease-in-out group-hover:scale-105 group-hover:brightness-105":
              isInteractive,
          })}
          {...props}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <span className="text-2xl opacity-20" aria-hidden="true">🔱</span>
        </div>
      )}
      {label ? (
        <Label
          title={label.title}
          amount={label.amount}
          currencyCode={label.currencyCode}
          position={label.position}
        />
      ) : null}
    </div>
  );
}
