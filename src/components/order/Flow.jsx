import { usePosDemo } from "@/context/PosDemoContext";
import styles from "./checkout.module.css";

export default function Flow({ step }) {
  const { brand } = usePosDemo();
  return (
    <ol className={styles.flow} aria-label="Tahap pemesanan">
      {[`Pilih ${brand.labels.seat}`, "Pilih menu", "Bayar", "Lacak pesanan"].map((t, i) => (
        <li key={t} data-on={i < step || undefined} aria-current={i === step - 1 ? "step" : undefined}>
          {t}
        </li>
      ))}
    </ol>
  );
}
