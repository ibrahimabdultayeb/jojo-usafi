import { notFound } from "next/navigation";

// No loading boundary: let Next send a real 404 before streaming the layout.
export default function MissingPage() { notFound(); }
