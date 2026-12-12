import { Suspense } from "react";
import Storefront from "@/components/order/Storefront";
import { PageLoader } from "@/components/ui/Loader";

export const metadata = { title: "Pesan Menu • ZERO100 PC CAFE" };

async function Resolved({ params }) {
  const { tableCode } = await params;
  return <Storefront tableCode={decodeURIComponent(tableCode).toUpperCase()} />;
}

export default function Page({ params }) {
  return (
    <Suspense fallback={<PageLoader label="Membuka menu…" />}>
      <Resolved params={params} />
    </Suspense>
  );
}
