'use client';
import {useEffect} from 'react';

/**
 * Registers the site's agent tools (lib/agentTools.js) with in-browser AI agents through WebMCP, on page load.
 * Chrome exposes the API as document.modelContext (older builds: navigator.modelContext). In browsers without it
 * nothing is loaded: the tools are imported only when the API exists.
 */
export default function AgentTools() {
  useEffect(() => {
    const modelContext = document.modelContext ?? navigator.modelContext;
    if (!modelContext?.registerTool) return undefined;
    const controller = new AbortController();
    import('../lib/agentTools').then(({agentTools, toolDescriptions}) => {
      if (controller.signal.aborted) return; // unmounted while the tools were loading
      for (const tool of toolDescriptions) {
        const {run} = agentTools.find((t) => t.name === tool.name);
        modelContext.registerTool({...tool, execute: async (args) => JSON.stringify(run(args ?? {}))}, {signal: controller.signal}).catch(() => {});
      }
    });
    return () => controller.abort();
  }, []);
  return null;
}
