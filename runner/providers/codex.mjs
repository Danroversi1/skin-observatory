// OpenAI Codex background agent via the Codex SDK.
// Requires OPENAI_API_KEY on the runner host. API usage is billed by OpenAI,
// separately from any ChatGPT subscription.
// Install on the runner host:  npm i @openai/codex-sdk
export async function runAgent({ cwd, prompt }) {
  const { Codex } = await import('@openai/codex-sdk');
  const codex = new Codex({ apiKey: process.env.OPENAI_API_KEY });
  const thread = codex.startThread({
    workingDirectory: cwd,
    sandboxMode: 'workspace-write', // edits confined to the worktree
    networkAccessEnabled: false,
    approvalPolicy: 'never',
  });
  await thread.run(prompt);
}
