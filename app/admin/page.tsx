import AdminApp from "@/components/admin/admin-app";

export const metadata = {
  title: "Управление",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminApp />;
}
