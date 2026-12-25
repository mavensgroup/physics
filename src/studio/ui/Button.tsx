import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

type NativeProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "type">;

export function Button({
  variant = "tonal",
  icon,
  children,
  ...rest
}: NativeProps & { variant?: "filled" | "tonal" | "text"; icon?: IconName }) {
  return (
    <button type="button" className="btn" data-variant={variant} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** Icon-only button. The label is required: it is both the tooltip and the accessible name. */
export function IconButton({ icon, label, ...rest }: NativeProps & { icon: IconName; label: string }) {
  return (
    <button type="button" className="icon-btn" aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
