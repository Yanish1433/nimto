import type { Wedding } from "@/lib/wedding";
import Sindoor from "../sindoor/Sindoor";

// Placeholder until the real design lands in the next commit.
export default function Chameli({ wedding }: { wedding: Wedding }) {
  return <Sindoor wedding={wedding} />;
}
