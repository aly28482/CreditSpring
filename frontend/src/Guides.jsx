export function StartFromZero() {
  return <section className="guide">
    <h2>No credit history yet?</h2>
    <p>One common way to start is a secured credit card backed by a fixed deposit (FD).</p>
    <ol className="steps" style={{ listStyle: "decimal", paddingLeft: 20 }}>
      <li style={{ display: "list-item" }}>Keep your emergency money aside. The FD stays locked as security.</li>
      <li style={{ display: "list-item" }}>Compare banks: minimum age, minimum FD, fees, interest, and whether the card is reported to credit bureaus.</li>
      <li style={{ display: "list-item" }}>Open the FD and apply. The bank decides eligibility; being 18 does not guarantee approval.</li>
      <li style={{ display: "list-item" }}>Spend a small, affordable amount, ideally under 30% of the limit.</li>
      <li style={{ display: "list-item" }}>Pay the full bill before the due date, every month.</li>
      <li style={{ display: "list-item" }}>After a few months, check that the card appears on your report.</li>
    </ol>
    <p>Employed and new to credit? The same steps apply. A bank may also consider you for an entry-level card based on income.</p>
  </section>;
}

export function CheckScore({ score }) {
  return <section className="guide">
    <h2>Check your score safely</h2>
    <p>{score ? `You entered ${score} out of 900. This is your own entry, not a verified score.` : "No score entered. If you have never borrowed, you may not have one yet."}</p>
    <p>CIBIL gives one free score and report each calendar year. Checking your own score does not lower it.</p>
    <p><a href="https://www.cibil.com/freecibilscore" target="_blank" rel="noreferrer">Get it from the official CIBIL website</a></p>
    <h3>What to look at in the report</h3>
    <p>Accounts you do not recognise, wrong balances or limits, late payments you did pay, and enquiries you did not make. Raise a dispute with CIBIL for anything wrong.</p>
    <p>Never share your OTP or password with anyone offering to improve your score.</p>
  </section>;
}
