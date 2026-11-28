// Claude background agent via Anthropic's Claude Agent SDK.
// Requires ANTHROPIC_API_KEY on the runner host. API usage is billed per
// token by Anthropic, separately from any Claude subscription.
// Install on the runner host:  npm i @anthropic-ai/claude-agent-sdk
export async function runAgent({ cwd, prompt }) {
  const { query } = await import('@anthropic-ai/claude-agent-sdk');
  let failure = null;
  for await (const message of query({
    prompt,
    options: {
      cwd,
      permissionMode: 'acceptEdits',
      allowedTools: ['Read', 'Glob', 'Grep', 'Edit', 'Write'], // no shell, no network
      maxTurns: 40,
    },
  })) {
    if (message.type === 'result' && message.subtype !== 'success') failure = message.subtype;
  }
  if (failure) throw new Error(`Claude agent ended with: ${failure}`);
}
