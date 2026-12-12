import { Suspense } from "react";
import Checkout from "@/components/order/Checkout";
import { PageLoader } from "@/components/ui/Loader";

export const metadata = { title: "Bayar QRIS • ZERO100 PC CAFE" };

async function Resolved({ params }) {
  const { tableCode } = await params;
  return <Checkout tableCode={decodeURIComponent(tableCode).toUpperCase()} />;
}

export default function Page({ params }) {
  return (
    <Suspense fallback={<PageLoader label="Menyiapkan pembayaran…" />}>
      <Resolved params={params} />
    </Suspense>
  );
}
