export const known = (value) =>
  typeof value === "string" &&
  !/^(?:unknown|check|unconfirmed|unsure)?$/i.test(value.trim())
    ? value.trim()
    : "";

export function reviewedLicense(row, review) {
  const explicit =
    known(review?.reviewed_license) ||
    known(review?.license) ||
    known(row.reviewed_license);
  if (explicit) return explicit;
  // Only use affirmative, project-wide statements. A path or an incidental
  // mention of a dependency's license is insufficient.
  const notes = review?.evidence_notes || "";
  const named = notes.match(
    /(?:^|\. )(?:License text identifies|README declares|LICENSE is) ((?:MIT|ISC|(?:Apache|[AL]?GPL|MPL|EPL|BSD)-[\w.-]+?|PolyForm Noncommercial \d+(?:\.\d+)*)(?: option| with a GPL add-on)?)(?=\.(?: |$)|$)/i,
  );
  if (named) return named[1];
  const dual = notes.match(/(?:^|\. )Dual (MIT or Apache-\d+\.\d+)(?:\.|$)/);
  if (dual) return dual[1];
  if (/LICENSE (?:contains the MIT grant|separates MIT code from)/i.test(notes))
    return "MIT";
  const reason = review?.qualifies_reason || "";
  if (/MIT template needs a separate Intelligence license/i.test(reason))
    return "MIT template + separate Intelligence license";
  if (/\bPolyForm Noncommercial\b/i.test(reason))
    return "PolyForm Noncommercial";
  if (/\bBusiness Source License\b/.test(reason))
    return "Business Source License";
  if (/\bFunctional Source terms\b/.test(reason))
    return "Functional Source License";
  if (/\bLobeHub Community License\b/.test(reason))
    return "LobeHub Community License";
  if (/\bCommons Clause\b/.test(reason)) return "Commons Clause restriction";
  if (/\bmodified Apache license\b/i.test(reason)) return "Modified Apache";
  if (
    /modified MIT|open-source terms for that runtime are unconfirmed/i.test(
      reason,
    )
  )
    return "Unconfirmed";
  if (/\bNo Capture license\b/i.test(reason)) return "No Capture";
  if (/\bMIT grant and the agent application is proprietary\b/.test(reason))
    return "Proprietary";
  return known(row.license) || "Unconfirmed";
}

export function evidenceLink(repo, commit, path) {
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit)) return;
  const parts = path.split("/");
  if (parts.some((part) => !part || part === "." || part === "..")) return;
  return (
    "https://github.com/" +
    repo +
    "/blob/" +
    commit +
    "/" +
    parts.map(encodeURIComponent).join("/")
  );
}

export const firstSentence = (text) => text.split(/(?<=[.!?])\s+/, 1)[0];

// Reviews use prose instead of a reason code. Group by the first recorded
// finding so a project that failed multiple checks is counted only once.
export function exclusionGroup(record) {
  const reason = firstSentence(record);
  if (
    /GUI exclusion/i.test(record) ||
    /native client for|terminal specifically for|client for the hosted/i.test(
      reason,
    )
  )
    return "Interfaces and controls for other agents";
  if (/branch tip predates|no recent commit|stale|inactive/i.test(reason))
    return "No recent commit";
  if (
    /licen[cs](?:e|ing)|without (?:the )?.*agent (?:implementation|source)|commercial|commons clause|functional source|reserves rights|private (?:runtime|source)|source is private|proprietary|closed modules|obfuscated code|redistribution|open.source grant/i.test(
      reason,
    )
  )
    return "Licensing or source availability";
  if (
    /software development|software feature|code editing|intended for programming|focused on programming|coding agent optimized|focuses on coding|coding session analysis|targets coding tasks/i.test(
      reason,
    )
  )
    return "Software development only";
  if (
    /constructing and invoking|incomplete|no runnable|prototype API|business customer service|simulation|training engine|library and cloud runner/i.test(
      reason,
    )
  )
    return "No ready-to-use personal assistant";
  if (
    /\bskills?\b|memory|plugin|plug-in|\bMCP\b|desktop controls|computer controls|prompts|automation utility|configuration|coordination rules|extension for|rules, verification|external agent|augmentation|augmenting|durability and learning/i.test(
      reason,
    )
  )
    return "Skills, memory and integrations";
  if (
    /deploy|host(?:ed|s|ing)|sandbox|workspaces|containers|operating system|production environment|workspace provides/i.test(
      reason,
    )
  )
    return "Hosting and deployment tools";
  if (
    /\bGUI\b|existing|interface|dashboard|client|skin|sessions|harness|terminal|grok bot|claude code|claude desktop|coding (?:CLIs|agents?)|another (?:coding )?agent|Hermes agent|manages the agents/i.test(
      reason,
    )
  )
    return "Interfaces and controls for other agents";
  return "Other exclusions";
}
