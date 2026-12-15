import { createRoot } from "react-dom/client";
import Store from "./app/Store";
import { seed } from "./app/data";
const files = (window as any).photos;
for (const a of seed.products) {
  a.image = files[a.image];
  a.detail = files[a.detail];
}
createRoot(document.getElementById("root")!).render(
  <Store initial="ro" product={null} offline data={seed} />,
);
