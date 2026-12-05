export function fakeBrowser(name, page = fakePage()) {
  const calls = [];
  return {
    name,
    calls,
    async newPage() {
      calls.push("newPage");
      return page;
    },
    async disconnect() {
      calls.push("disconnect");
    },
    async close() {
      calls.push("close");
    },
  };
}

export function fakePage({ pdf = "PDF", failOn } = {}) {
  const calls = [];
  const step = async (name, result) => {
    calls.push(name);
    if (failOn === name) throw new Error(name + " failed");
    return result;
  };
  return {
    calls,
    setContent: () => step("setContent"),
    waitForFunction: () => step("waitForFunction"),
    pdf: () => step("pdf", pdf),
    close: () => step("close"),
  };
}

export function fakePuppeteer({ sessions = () => [], connect, launch }) {
  return {
    sessions: async () => sessions(),
    connect: async (_binding, id) => connect(id),
    launch: async () => launch(),
  };
}
