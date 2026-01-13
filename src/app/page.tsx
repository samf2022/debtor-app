import { redirect } from "next/navigation";

export default function Home() {
  // Redirect to admin home page
  redirect("/home");
}
