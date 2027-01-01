import { renderToString } from "react-dom/server";
import { Directory } from "./directory";
import type { Data } from "./shared";
export function generate(
  { agents, source }: Data,
  write: (page: {
    title: string;
    path: string;
    html: string;
    props?: Data;
  }) => void,
) {
  const props = { source, agents: agents.filter((a) => !a.excluded) };
  write({
    title: "Open Personal Agents Census",
    path: "/",
    html: renderToString(<Directory {...props} />),
    props,
  });
}
