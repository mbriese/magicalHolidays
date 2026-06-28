import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth";

// Guards every /admin route. Non-authenticated users go to login;
// authenticated non-admins are sent home.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthUser();

  if (!user) {
    redirect("/login?callbackUrl=/admin/blog");
  }
  if (user.role !== "ADMIN") {
    redirect("/");
  }

  return <>{children}</>;
}
