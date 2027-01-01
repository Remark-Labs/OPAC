import { Home } from "./home";
import { Compare } from "./compare";
import { hydrateRoot } from "react-dom/client";
import { Directory } from "./directory";
import "@fontsource-variable/inter/index.css";
import "./style.css";
const data = JSON.parse(document.getElementById("data")!.textContent!);
const Page = location.pathname.startsWith("/compare")
  ? Compare
  : location.pathname.startsWith("/directory")
    ? Directory
    : Home;
const params = new URLSearchParams(location.search);
if (
  Page === Home &&
  ["q", "category", "license", "min", "level", "sort", "desc", "page"].some(
    (key) => params.has(key),
  )
) {
  location.replace("/directory/" + location.search + location.hash);
} else {
  hydrateRoot(document.getElementById("root")!, <Page {...data} />);
}
