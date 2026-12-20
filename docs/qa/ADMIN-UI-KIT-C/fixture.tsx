import { createRoot } from "react-dom/client";
import { useState } from "react";
import { JellyRadio } from "@/components/admin/kit/JellyRadio";
import "@/app/globals.css";
import "@/app/(admin)/admin/admin.css";
import "@/app/(admin)/admin/admin-motion.css";

// Isolated component tests only. No router, account or application data.
function Controls() {
  const [method, setMethod] = useState("");
  return (
    <form style={{ minWidth: 0, width: "100%", padding: 18, minHeight: 1800 }}>
      <JellyRadio label="Njia ya Malipo" name="method" value={method} onChange={setMethod}
        error={method ? undefined : "Chagua njia ya malipo."}
        items={[
          { value: "cash", label: "Taslimu" },
          { value: "card", label: "Kadi", disabled: true },
          { value: "mobile", label: "Malipo kwa Kutumia Simu ya Mkononi" },
        ]} />
    </form>
  );
}

createRoot(document.getElementById("root")!).render(<Controls />);
