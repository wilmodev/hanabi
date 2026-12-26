import type { Metadata } from "next";
import { MyList } from "./MyList";

export const metadata: Metadata = {
  title: "Mi lista",
  // Personal, client-side list: nothing for search engines to index.
  robots: { index: false },
};

export default function Page() {
  return <MyList />;
}
