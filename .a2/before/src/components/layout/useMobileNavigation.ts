import { useEffect, useState } from "react";

export function useMobileNavigation() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const media = matchMedia("(width < 1024px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return mobile;
}
