import { Contribute } from "./contribute";
import { Home } from "./home";
import { Compare } from "./compare";
import { Exclusions } from "./exclusions";
import { About } from "./about";
import { renderToString } from "react-dom/server";
import { Directory } from "./directory";
import { AgentPage } from "./agent";
import { url, type Data } from "./shared";
export function generate(
  data: Data,
  write: (page: {
    title: string;
    path: string;
    html: string;
    props?: Data;
  }) => void,
) {
  const { agents, summary, levelTotals } = data;
  write({
    title: "About the census",
    path: "/about/",
    html: renderToString(<About {...data} />),
  });
  write({
    title: "What we left out",
    path: "/exclusions/",
    html: renderToString(<Exclusions {...data} />),
  });
  write({
    title: "Contribute",
    path: "/contribute/",
    html: renderToString(<Contribute {...data} />),
  });
  for (const agent of agents) {
    write({
      title: agent.name + " · " + agent.repo,
      path: url(agent),
      html: renderToString(<AgentPage a={agent} summary={summary} />),
    });
  }
  const props = {
    summary,
    levelTotals,
    agents: agents
      .filter((a) => !a.excluded)
      .map(
        ({
          setup,
          install,
          channels,
          access,
          reason,
          reviewedAt,
          readmeUrl,
          licenseUrl,
          exclusion,
          unsure,
          unknownHeadless,
          missingUninstall,
          ...rest
        }) => ({
          ...rest,
          reason: "",
          setup: setup && { status: setup.status, file: setup.file },
        }),
      ),
  };
  write({
    title: "Compare agents",
    path: "/compare/",
    html: renderToString(<Compare {...props} />),
    props,
  });
  write({
    title: "Open Personal Agents Census",
    path: "/",
    html: renderToString(<Home {...props} />),
    props,
  });
  write({
    title: "Agent directory",
    path: "/directory/",
    html: renderToString(<Directory {...props} />),
    props,
  });
}
