import { notFound, redirect } from "next/navigation";
import { wrapped } from "@/lib/wrapped";

/** Until more stories are published, /wrapped goes straight to the first one. */
export default function WrappedIndex() {
  const first = wrapped.published[0];
  if (!first) notFound();
  redirect(`/wrapped/${first}`);
}
