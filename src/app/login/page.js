import { Suspense } from "react";
import LoginView from "@/components/home/LoginView";
import { PageLoader } from "@/components/ui/Loader";

export const metadata = { title: "Masuk Staff • ZERO100 POS" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoader label="Menyiapkan halaman masuk…" />}>
      <LoginView />
    </Suspense>
  );
}
