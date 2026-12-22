import type { Metadata } from "next";
import { MyList } from "./MyList";

export const metadata: Metadata = { title: "Mi lista" };

export default function Page() {
  return <MyList />;
}
