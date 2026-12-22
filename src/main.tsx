import { createRoot } from "react-dom/client";
import { MarketApp } from "./features/market/components/MarketApp";
import "./style.css";

createRoot(document.getElementById("root")!).render(<MarketApp />);
