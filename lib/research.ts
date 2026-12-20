type Result = {
  pageid: number;
  title: string;
  extract?: string;
  index: number;
};
// The search tool has a narrow public API scope and never forwards message history.
export async function research(
  text: string,
  deep: boolean,
  signal: AbortSignal,
) {
  const query = text.trim().slice(0, 240);
  if (!query) return "Enter a topic to look up.";
  const web =
    "[Search the web](https://www.google.com/search?q=" +
    encodeURIComponent(query) +
    ")";
  const more = deep
    ? " · [Find academic publications](https://scholar.google.com/scholar?q=" +
      encodeURIComponent(query) +
      ")"
    : "";
  try {
    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: query,
      gsrlimit: deep ? "6" : "3",
      prop: "extracts",
      exintro: "1",
      explaintext: "1",
      exlimit: "max",
      format: "json",
      origin: "*",
    });
    const response = await fetch(
      "https://en.wikipedia.org/w/api.php?" + params,
      {
        signal: AbortSignal.any([signal, AbortSignal.timeout(7000)]),
        credentials: "omit",
        referrerPolicy: "no-referrer",
      },
    );
    if (!response.ok) throw Error();
    const data = await response.json();
    const entries = (Object.values(data.query?.pages || {}) as Result[]).sort(
      (a, b) => a.index - b.index,
    );
    if (!entries.length)
      return (
        "No encyclopedia matches found. Try a shorter topic.\n\n" + web + more
      );
    return (
      "### Sources from Wikipedia\n\n" +
      entries
        .map(
          ({ pageid, title, extract }) =>
            "**[" +
            title +
            "](https://en.wikipedia.org/?curid=" +
            pageid +
            ")**\n\n" +
            (extract?.split(/(?<=[.!?])\s/)[0] || "").slice(0, 460),
        )
        .join("\n\n") +
      "\n\n" +
      web +
      more +
      "\n\nExcerpts by [Wikipedia contributors](https://creativecommons.org/licenses/by-sa/4.0/). Check primary sources before relying on them."
    );
  } catch (e) {
    if (signal.aborted) throw e;
    return (
      "Live encyclopedia search was unavailable. You can continue with these searches.\n\n" +
      web +
      more
    );
  }
}
