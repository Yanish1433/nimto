import type { ReactNode } from "react";
import "./ui.css";

type Props = {
  title: ReactNode;
  /** One line to two sentences under the heading. */
  lead?: ReactNode;
  /** Heading level: h2 by default. */
  level?: 2 | 3;
  id?: string;
  className?: string;
};

/** A section's heading and the line under it. Font and size come from the --nm-* tokens. */
export default function SectionHeading({ title, lead, level = 2, id, className = "" }: Props) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className={`nm-heading ${className}`}>
      <H id={id} className="nm-heading__title">
        {title}
      </H>
      {lead && <p className="nm-heading__lead">{lead}</p>}
    </div>
  );
}
