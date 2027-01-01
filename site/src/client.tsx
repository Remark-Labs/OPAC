import { hydrateRoot } from "react-dom/client";
import { Directory } from "./directory";
import "@fontsource-variable/inter/index.css";
import "./style.css";
const data = JSON.parse(document.getElementById("data")!.textContent!);
hydrateRoot(document.getElementById("root")!, <Directory {...data} />);
