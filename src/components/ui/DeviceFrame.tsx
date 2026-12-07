import type { ReactNode } from "react";
import "./ui.css";

type Props = {
  kind: "phone" | "laptop";
  /** What shows on the screen: a screenshot, or live markup. */
  children: ReactNode;
  className?: string;
};

/**
 * A phone or a laptop drawn in CSS around a screen. The frame takes the width its parent gives it and keeps the
 * device's proportions: a phone screen is 390 x 844, a laptop screen 16:10.
 */
export default function DeviceFrame({ kind, children, className = "" }: Props) {
  if (kind === "phone") {
    return (
      <div className={`nm-phone ${className}`}>
        <div className="nm-phone__screen">{children}</div>
      </div>
    );
  }
  return (
    <div className={`nm-laptop ${className}`}>
      <div className="nm-laptop__lid">
        <div className="nm-laptop__screen">{children}</div>
      </div>
      <div className="nm-laptop__base" />
    </div>
  );
}
