import Feedback from '@/components/Feedback';
import {
  awaitingSource, budget, journalists, leadNotice, methods, premise, referrals, sections, storySteps, timeline,
} from '@/content/site';

const usd = (n: number) => '$' + n.toLocaleString('en-US');

function Pending({ id }: { id: string }) {
  if (!awaitingSource[id]) return null;
  return (
    <div className="pending-src">
      Not yet migrated: {awaitingSource[id].toLowerCase()} from the original site will be restored here once the
      original source is imported.
    </div>
  );
}

function Block({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section className="block" id={id} data-section={sections.find((s) => s.id === id)?.label ?? id}>
      <div className="wrap">
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

export default function Home() {
  const sum = budget.lines.reduce((t, l) => t + l.amount, 0);
  const max = Math.max(...budget.lines.map((l) => l.amount));
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <a className="brand" href="#premise">Skin Observatory</a>
          <nav className="nav">
            {sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.label}</a>)}
          </nav>
          <a className="account" href="/review">Review</a>
        </div>
      </header>

      <main>
        <section className="hero" id="premise" data-section="Premise">
          <div className="wrap">
            <div className="kicker">{premise.kicker}</div>
            <h1>{premise.title}</h1>
            <p className="lede">{premise.lede}</p>
            <div className="body">{premise.body.map((p) => <p key={p}>{p}</p>)}</div>
          </div>
        </section>

        <Block id="research" eyebrow="Research framing" title="What the research is, and what it is not">
          <p>
            The story is built on one piece of research: the Skin Observatory study of global access to dermatologic
            care. The film’s job is to show a young person learning to read it carefully, including its limits.
          </p>
          <div className="note"><strong>Key-informant survey</strong><p>{methods.note}</p></div>
          <div className="note lime"><strong>Limit of the claims</strong><p>{methods.limit}</p></div>
        </Block>

        <Block id="methods" eyebrow="Study methods & data findings" title="A 47-question survey across 197 countries and areas">
          <div className="grid g3">
            {methods.facts.map((f) => (
              <div className="card stat" key={f.label}><div className="value">{f.value}</div><div className="label">{f.label}</div></div>
            ))}
          </div>
          <h3 style={{ margin: '48px 0 16px' }}>{methods.comparison.title}</h3>
          <div className="tablewrap">
            <table>
              <thead><tr><th></th><th>Niger</th><th>Australia</th></tr></thead>
              <tbody>
                {methods.comparison.rows.map((r) => (
                  <tr key={r.label}><td>{r.label}</td><td>{r.niger}</td><td>{r.australia}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="note blue"><strong>Approximate figures</strong><p>{methods.comparison.derivedNote}</p></div>
          <div className="note open"><strong>{methods.openQuestion.title}</strong><p>{methods.openQuestion.text}</p></div>
        </Block>

        <Block id="story" eyebrow="Story map & editorial decisions" title="Her discovery process, in order">
          <div className="grid g3">
            {storySteps.map((s) => (
              <div className="card step" key={s.n}><div className="n">{s.n}</div><h3>{s.title}</h3><p>{s.text}</p></div>
            ))}
          </div>
          <div className="note"><strong>Fallback</strong><p>Remote interviews and local production replace travel wherever travel is not approved.</p></div>
          <Pending id="story" />
        </Block>

        <Block id="timeline" eyebrow="Timeline" title={`${timeline.start} to ${timeline.end}`}>
          <div className="note lime"><strong>April deliverable</strong><p>{timeline.deliverable}</p></div>
          <Pending id="timeline" />
        </Block>

        <Block id="referrals" eyebrow="Niger" title="Candidate school and youth-club referral channels">
          <div className="note open"><p>{leadNotice}</p></div>
          <ul className="leads">{referrals.map((r) => <li key={r}><span>{r}</span><span className="tag">Unverified lead</span></li>)}</ul>
        </Block>

        <Block id="journalists" eyebrow="Niger" title="Adult journalist consultant leads">
          <div className="note open"><p>{leadNotice}</p></div>
          <ul className="leads">{journalists.map((r) => <li key={r}><span>{r}</span><span className="tag">Unverified lead</span></li>)}</ul>
        </Block>

        <Block id="caveats" eyebrow="Planning caveats" title="Niger school year and travel windows">
          <p>
            Filming has to fit around her school year, and travel depends on approvals that may not be granted. Remote
            interviews and local production are the fallback when travel is not approved.
          </p>
          <Pending id="caveats" />
        </Block>

        <Block id="budget" eyebrow={budget.label} title={`${usd(budget.total)} preliminary budget`}>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Line</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
              <tbody>
                {budget.lines.map((l) => (
                  <tr key={l.label}>
                    <td>{l.label}<div className="bar" style={{ width: `${(l.amount / max) * 100}%` }} /></td>
                    <td className="num">{usd(l.amount)}</td>
                  </tr>
                ))}
                <tr className="total"><td>Total</td><td className="num">{usd(sum)}</td></tr>
              </tbody>
            </table>
          </div>
          <p style={{ marginTop: 20, color: 'var(--muted)' }}>
            Preliminary. This budget covers work through the April rough cut and book proposal; finishing a feature
            would need its own approved schedule and budget.
          </p>
        </Block>

        <Block id="sources" eyebrow="Sources" title="Sources and references">
          <Pending id="sources" />
        </Block>
      </main>

      <footer><div className="wrap">Internal development document. Select any text to leave a note for the team.</div></footer>
      <Feedback sections={sections.map((s) => s.label)} />
    </>
  );
}
