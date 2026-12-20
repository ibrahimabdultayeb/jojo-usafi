import { createRoot } from "react-dom/client";
import { useState } from "react";
import { FormsShowcase } from "@/components/admin/kit/showcase/FormsShowcase";
import { PageHeader } from "@/components/admin/kit/PageHeader";
import { ScrubField } from "@/components/admin/kit/ScrubField";
import { SpringCheck } from "@/components/admin/kit/SpringCheck";
import { JellyRadio } from "@/components/admin/kit/JellyRadio";
import "@/app/globals.css";
import "@/app/(admin)/admin/admin.css";
import "@/app/(admin)/admin/admin-motion.css";

// Isolated component tests only. No router, account or application data.
function Controls() {
  const [method, setMethod] = useState("");
  const [all, setAll] = useState<boolean | null>(null);
  const [quantity, setQuantity] = useState(4);
  return (
    <form style={{ minWidth: 0, width: "100%", padding: 18, minHeight: 1800 }}>
      <JellyRadio label="Njia ya Malipo" name="method" value={method} onChange={setMethod}
        error={method ? undefined : "Chagua njia ya malipo."}
        items={[
          { value: "cash", label: "Taslimu" },
          { value: "card", label: "Kadi", disabled: true },
          { value: "mobile", label: "Malipo kwa Kutumia Simu ya Mkononi" },
        ]} />
      <SpringCheck label="Select All" description="Include all items" name="all"
        checked={all === true} indeterminate={all === null} onChange={setAll} />
      <SpringCheck label="Locked" defaultChecked disabled />
      <ScrubField label="Quantity" name="count" value={quantity} onChange={setQuantity}
        min={2} max={50} step={2} suffix="pcs" decreaseLabel="Decrease" increaseLabel="Increase"
        invalidMessage="Use multiples of two from 2 to 50." />
      <PageHeader
        title="Mipangilio ya Duka"
        breadcrumb={<a href="#root">Muhtasari</a>}
        description="Kagua maelezo ya duka lako na uhifadhi mabadiliko."
        actions={<>
          <button type="button">Ghairi</button>
          <button type="button">Hifadhi Mabadiliko</button>
        </>}
        toolbar={<><input type="search" aria-label="Tafuta" /><button type="button">Chuja</button></>}
      />
      <PageHeader title="Hesabu" headingLevel={2} />
    </form>
  );
}

const root = document.getElementById("root")!;
const locale = root.dataset.locale;
createRoot(root).render(locale === "en" || locale === "sw"
  ? <div style={{ padding: 18, minWidth: 0, width: "100%" }}><FormsShowcase locale={locale} /></div>
  : <Controls />);
