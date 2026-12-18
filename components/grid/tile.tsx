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
        "group flex h-full w-full items-center justify-center overflow-hidden rounded-lg border bg-gradient-to-br from-[#1d1a12] via-brand-dark to-brand-dark transition-[border-color,box-shadow] duration-300 hover:border-brand-gold hover:shadow-[0_0_20px_rgba(204,177,115,0.1)]",
        {
          relative: label,
          "border-2 border-brand-gold": active,
          "border-brand-dark-gold/20": !active,
        },
      )}
    >
      {props.src ? (
        <Image
          className={clsx("relative h-full w-full object-contain", {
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
