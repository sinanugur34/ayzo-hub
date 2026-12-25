import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | AYZO",
  description: "Privacy Policy for AYZO.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16 text-zinc-300">
      <h1 className="text-3xl font-semibold text-white">Privacy Policy</h1>

      <p className="mt-4 text-sm text-zinc-500">
        Last updated: September 10, 2026
      </p>

      <div className="mt-10 space-y-8 text-sm leading-7">
        <section>
          <h2 className="text-lg font-semibold text-white">1. Information We Process</h2>
          <p className="mt-2">
            AYZO may process account information, authentication data, usage
            information, device and technical data, and information you submit
            when using the service, including research subjects, saved analyses,
            watchlists, notes and historical evidence associated with your account.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">2. Blockchain Data</h2>
          <p className="mt-2">
            Public blockchain addresses and transaction data analyzed through
            AYZO are obtained from public blockchain networks and related data
            providers. Public data may still relate to identifiable people. AYZO
            cannot remove records from public blockchains. Account-linked research
            records are handled separately.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">3. How We Use Information</h2>
          <p className="mt-2">
            We use information to operate, secure, maintain, improve, and
            support AYZO, enforce usage limits, prevent abuse, and understand
            service performance. Guest analysis limits use a signed device cookie
            and keyed hashes of IP and device identifiers to manage usage and abuse.
            The device cookie is configured for up to one year; guest quota counters
            are configured for a 24-hour window.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">4. Payments</h2>
          <p className="mt-2">
            Payment information for paid subscriptions may be processed by our
            authorized Merchant of Record and payment provider. AYZO does not
            need to store full payment card details in order to provide the
            service. Purchases made through Google Play are processed through
            Google Play and associated subscription verification systems.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">5. Analytics and Service Providers</h2>
          <p className="mt-2">
            We may use infrastructure, analytics, authentication, email, and
            blockchain data providers as necessary to operate AYZO. These
            providers process information subject to their applicable terms and
            privacy obligations. The Hub offers optional Google Analytics and
            first-party product usage analytics. Use Analytics preferences at the
            bottom of the Hub to reject or withdraw optional analytics at any time.
            Withdrawal stops future optional collection in that browser; it does
            not itself erase previously collected data. Essential service, security
            and subscription processing are separate from optional analytics.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">6. Data Retention</h2>
          <p className="mt-2">
            We retain information only for as long as reasonably necessary for
            operational, security, legal, accounting, and service purposes.
            Automatic Evidence History is designed to retain the latest 20
            automatic baselines per account and exact research subject, subject
            to successful cleanup. Manually saved research is separate. When enabled, the server-issued receipt is configured to expire after 24 hours; this does not delete a saved or downloaded copy. Evidence Locker records are separate account-linked records.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">7. Optional sharing and integrations</h2>
          <p className="mt-2">
            Where available, you can explicitly create a shared evidence link
            that permits anyone holding the link to view the research subject
            and selected observations for up to 24 hours. The link can be
            revoked, but revocation cannot recall copies already obtained by
            recipients. Shared evidence is not a private account session.
            Keep sharing links confidential until you choose to disclose them.
          </p>
          <p className="mt-2">
            Where enabled, the optional bridge lookup sends the selected
            transaction hash to Wormholescan after your confirmation. External
            integrations such as a locally configured Telegram bot are subject
            to those services&apos; own data practices. Do not send private
            research or API credentials to a third party you do not trust.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">8. Your Rights</h2>
          <p className="mt-2">
            Depending on your jurisdiction, you may have rights regarding
            access, correction, deletion, objection, restriction, or data
            portability. Requests may be made through AYZO&apos;s official contact
            channels. See our{" "}
            <a href="/account/delete" className="text-violet-300 underline">account deletion instructions</a>
            {" "}or contact{" "}
            <a href="mailto:contact@ayzo.io" className="text-violet-300 underline">contact@ayzo.io</a>.
            The marketing website has a separate{" "}
            <a href="https://ayzo.io/privacy.html" className="text-violet-300 underline">website privacy notice</a>.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">9. Changes</h2>
          <p className="mt-2">
            We may update this Privacy Policy as our practices or legal
            obligations change. The current version will be published here.
          </p>
        </section>
      </div>
    </main>
  );
}
