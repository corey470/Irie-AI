export default function About() {
  return (
    <article className="px-6 py-24 text-foreground">
      <div className="mx-auto max-w-3xl space-y-10">
        <header className="space-y-4">
          <p className="text-sm font-medium text-muted-foreground">irie.ai</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">About Irie AI</h1>
          <p className="text-muted-foreground text-base leading-relaxed sm:text-lg">Irie AI lets anyone build AI products and automations, simply and well. With its streamlined interface and guided chat, building with AI has never been easier. Today that means AI receptionists and websites, and websites that talk when you attach a receptionist to one. More products are on the way.</p>
        </header>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">What we do</h2>
          <p>Irie AI is for shipping AI products, not for stitching the tools together yourself. Each product starts from a template, and a guided chat builds it with you. A receptionist used to mean juggling Retell, prompt writing, voice selection, and a stack of calendar or CRM integrations; a client website meant designing and writing every page by hand. Irie AI collapses both into one flow: you describe the business, and we build and connect it end-to-end.</p>
          <p>Your receptionists live in <strong className="font-medium text-foreground">your</strong> Retell AI account — not ours. You keep ownership of the agent, numbers, and call data. Websites are hosted by Irie AI, and you can download any of them to host anywhere.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Who it&#x27;s for</h2>
          <p>Irie AI is built for people starting or running an AI business or agency. They want to build and deliver AI products for clients without becoming integration engineers. If you can describe the job in words, you can ship it.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Founder</h2>
          <div className="flex gap-4 items-start">
            <span
              aria-hidden="true"
              className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-secondary text-3xl font-semibold tracking-tight text-foreground"
            >
              I
            </span>
            <p>
              Irie AI is built by people who were tired of stitching voice agents together by hand.
              Everything here comes out of that: one flow, from a sentence to something a client can call.
            </p>
          </div>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">How to find us</h2>
          <p>The company is named <strong className="font-medium text-foreground">Irie AI</strong>, or Irie for short. The site is <a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/">irie.ai</a>.</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Explore</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li><a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/ai-receptionist-builder">AI Receptionist Builder</a></li>
            <li><a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/ai-website-builder">AI Website Builder</a></li>
            <li><a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/retell-ai-builder">Retell AI Builder</a></li>
            <li><a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/integrations">Integrations</a></li>
            <li><a className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground" href="/signup">Start building for free</a></li>
          </ul>
        </section>
        <section className="space-y-4">
          <h2 className="text-subtitle font-semibold">Contact</h2>
          <p>Email <a href="mailto:mail@irie.ai" className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground">mail@irie.ai</a>.</p>
        </section>
      </div>
    </article>
  );
}
