import { Link } from 'react-router-dom'
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_OPERATOR,
  TERMS_EFFECTIVE_DATE,
} from '../config/legal'
import './Settings.css'

/** Readable signed in or signed out: reachable from the signup form. */
function TermsPage() {
  return (
    <section>
      <h1 className="page-title">Terms of Use</h1>

      <div className="detail-actions">
        <Link className="btn btn-secondary" to="/settings">
          Back
        </Link>
      </div>

      <div className="page-panel legal-document">
        <p className="legal-effective">
          <strong>Effective Date: {TERMS_EFFECTIVE_DATE}</strong>
        </p>

        <h2>1. Acceptance of Terms</h2>
        <p>
          These Terms of Use ("Terms") govern your access to and use of{' '}
          <strong>Easy Poker Ledger</strong>, including its website, Progressive
          Web App (PWA), mobile applications, and related services ("Easy Poker
          Ledger", the "App", or the "Service").
        </p>
        <p>
          Easy Poker Ledger is operated by <strong>{LEGAL_OPERATOR}</strong>{' '}
          ("we", "us", or "our").
        </p>
        <p>
          By creating an account after accepting these Terms, or by otherwise
          using the Service where legally permitted, you agree to these Terms.
        </p>
        <p>If you do not agree to these Terms, do not use the Service.</p>

        <h2>2. Description of the Service</h2>
        <p>
          Easy Poker Ledger is a personal poker tracking and note-taking tool.
        </p>
        <p>The Service may allow users to:</p>
        <ul>
          <li>record poker sessions;</li>
          <li>
            record buy-ins, cash-outs, stakes, locations, and session times;
          </li>
          <li>calculate results and statistics;</li>
          <li>maintain player profiles and private notes;</li>
          <li>filter and review historical information;</li>
          <li>create and restore backups;</li>
          <li>
            use other poker-related organizational or analytical tools.
          </li>
        </ul>
        <p>Features may change over time.</p>

        <h2>3. No Gambling Services</h2>
        <p>
          Easy Poker Ledger is <strong>not</strong>:
        </p>
        <ul>
          <li>an online casino;</li>
          <li>a gambling operator;</li>
          <li>a poker operator;</li>
          <li>a sportsbook;</li>
          <li>a betting intermediary;</li>
          <li>a payment processor for gambling activity.</li>
        </ul>
        <p>
          Easy Poker Ledger does not itself accept, hold, facilitate, settle, or
          pay wagers.
        </p>
        <p>
          The App is intended as an informational, record-keeping, and
          analytical tool.
        </p>
        <p>
          Nothing in the App constitutes encouragement to participate in
          unlawful gambling.
        </p>
        <p>
          You are solely responsible for ensuring that any poker or gambling
          activity in which you participate is lawful in your jurisdiction.
        </p>

        <h2>4. No Financial or Professional Advice</h2>
        <p>
          Statistics, graphs, calculations, player notes, range tools, and other
          information presented by Easy Poker Ledger are provided for
          informational purposes only.
        </p>
        <p>They do not constitute:</p>
        <ul>
          <li>financial advice;</li>
          <li>investment advice;</li>
          <li>gambling advice;</li>
          <li>legal advice;</li>
          <li>tax advice;</li>
          <li>professional poker coaching;</li>
          <li>any guarantee of future results.</li>
        </ul>
        <p>
          Past poker results do not guarantee future performance.
        </p>
        <p>
          You remain solely responsible for your playing decisions and financial
          decisions.
        </p>

        <h2>5. Eligibility</h2>
        <p>You may use Easy Poker Ledger only if:</p>
        <ul>
          <li>you are legally capable of agreeing to these Terms;</li>
          <li>your use of the Service is lawful where you live;</li>
          <li>you comply with any applicable age restrictions.</li>
        </ul>
        <p>
          The Service is not intended to circumvent local gambling, age,
          financial, or other legal restrictions.
        </p>

        <h2>6. User Accounts</h2>
        <p>Some features require an account.</p>
        <p>
          You agree to provide information reasonably necessary to create and
          operate your account.
        </p>
        <p>You are responsible for:</p>
        <ul>
          <li>maintaining control of your account;</li>
          <li>keeping your credentials secure;</li>
          <li>activities performed through your account;</li>
          <li>
            promptly notifying us if you believe your account has been
            compromised.
          </li>
        </ul>
        <p>
          You may not intentionally access another person's account without
          authorization.
        </p>

        <h2>7. User Content and Data</h2>
        <p>
          You retain ownership of the information you enter into Easy Poker
          Ledger.
        </p>
        <p>This may include:</p>
        <ul>
          <li>session information;</li>
          <li>notes;</li>
          <li>player identifiers;</li>
          <li>tags;</li>
          <li>backup data;</li>
          <li>other user-created content.</li>
        </ul>
        <p>
          You grant us a limited right to process this information only as
          necessary to operate, maintain, secure, and provide the Service.
        </p>
        <p>
          You represent that you have the right to store the information you
          submit and that your use of the Service does not violate applicable
          law or the rights of another person.
        </p>

        <h2>8. Information About Other Players</h2>
        <p>
          The App may allow you to record names, nicknames, observations, tags,
          or notes regarding people you play with.
        </p>
        <p>You are solely responsible for such information.</p>
        <p>You agree not to use the Service to:</p>
        <ul>
          <li>unlawfully collect personal information;</li>
          <li>harass, threaten, stalk, or defame others;</li>
          <li>store unlawful content;</li>
          <li>violate privacy or data protection laws;</li>
          <li>
            store highly sensitive information where you have no legitimate or
            lawful reason to do so.
          </li>
        </ul>

        <h2>9. Backups</h2>
        <p>
          Easy Poker Ledger may provide export and restore functionality.
        </p>
        <p>You are responsible for:</p>
        <ul>
          <li>creating backups when appropriate;</li>
          <li>safely storing downloaded backup files;</li>
          <li>protecting backup files from unauthorized access;</li>
          <li>verifying successful restoration where necessary.</li>
        </ul>
        <p>
          We do not guarantee that every backup will remain compatible with
          every future version of the Service indefinitely.
        </p>
        <p>
          We may introduce reasonable migration mechanisms as backup formats
          evolve.
        </p>

        <h2>10. Acceptable Use</h2>
        <p>You may not:</p>
        <ul>
          <li>use the Service for unlawful purposes;</li>
          <li>
            attempt to gain unauthorized access to accounts, databases,
            infrastructure, or systems;
          </li>
          <li>probe or exploit security vulnerabilities;</li>
          <li>interfere with the operation of the Service;</li>
          <li>distribute malware or harmful code;</li>
          <li>
            scrape or automate access in a manner that materially disrupts the
            Service;
          </li>
          <li>reverse engineer the Service where prohibited by law;</li>
          <li>impersonate another person;</li>
          <li>
            use the Service to infringe intellectual property, privacy, or other
            legal rights;
          </li>
          <li>
            circumvent technical limitations intended to protect the Service.
          </li>
        </ul>
        <p>Reasonable personal use of the Service is permitted.</p>

        <h2>11. Service Availability</h2>
        <p>
          We aim to make Easy Poker Ledger reliable, but we do not guarantee
          uninterrupted or error-free operation.
        </p>
        <p>The Service may temporarily be unavailable because of:</p>
        <ul>
          <li>maintenance;</li>
          <li>software errors;</li>
          <li>internet connectivity;</li>
          <li>hosting or database outages;</li>
          <li>third-party provider failures;</li>
          <li>security incidents;</li>
          <li>circumstances outside our reasonable control.</li>
        </ul>
        <p>
          Features may be modified, added, suspended, or discontinued.
        </p>
        <p>
          Where practical, we will seek to avoid unnecessary loss of user data.
        </p>

        <h2>12. Accuracy of Calculations and Data</h2>
        <p>
          Easy Poker Ledger performs calculations using information entered by
          users.
        </p>
        <p>Results may be inaccurate if:</p>
        <ul>
          <li>data was entered incorrectly;</li>
          <li>information is incomplete;</li>
          <li>a software defect occurs;</li>
          <li>
            assumptions used by a feature do not reflect the underlying game or
            situation.
          </li>
        </ul>
        <p>
          You should independently verify information where accuracy is
          important.
        </p>
        <p>
          We are not responsible for gambling losses or other financial
          consequences resulting from reliance on data displayed by the Service.
        </p>

        <h2>13. Free and Paid Features</h2>
        <p>Easy Poker Ledger is currently available without charge.</p>
        <p>
          We may introduce optional paid features, premium functionality, or
          other paid services in the future.
        </p>
        <p>Any applicable:</p>
        <ul>
          <li>price;</li>
          <li>payment terms;</li>
          <li>duration of access;</li>
          <li>refund rules;</li>
          <li>platform billing terms;</li>
        </ul>
        <p>will be disclosed before a user purchases the relevant feature.</p>
        <p>
          Existing free functionality may evolve over time, subject to
          applicable law and any commitments made to users.
        </p>
        <p>
          Where payments are processed through Apple, Google, or another payment
          provider, additional terms of that provider may apply.
        </p>

        <h2>14. Intellectual Property</h2>
        <p>You retain all rights you may have in your User Content.</p>
        <p>
          Except for User Content and third-party or open-source materials, Easy
          Poker Ledger's original software, branding, interface designs, text,
          graphics, and other original materials are owned by the operator of
          Easy Poker Ledger or used under applicable licenses.
        </p>
        <p>
          Third-party and open-source components remain the property of their
          respective owners and are subject to their applicable licenses.
        </p>
        <p>
          Subject to these Terms, you receive a limited, personal,
          non-exclusive, non-transferable, revocable right to use Easy Poker
          Ledger for its intended purposes.
        </p>
        <p>
          These Terms do not transfer ownership of Easy Poker Ledger or
          third-party intellectual property to you.
        </p>

        <h2>15. Feedback</h2>
        <p>
          If you voluntarily provide ideas, suggestions, bug reports, or
          feedback about Easy Poker Ledger, you permit us to use that feedback to
          improve or develop the Service without obligation to compensate you.
        </p>
        <p>
          This does not transfer ownership of your private poker records or
          other User Content.
        </p>

        <h2>16. Third-Party Services</h2>
        <p>
          The Service depends on third-party infrastructure and service
          providers, including providers of hosting, authentication, database,
          networking, and related technical services.
        </p>
        <p>
          We are not responsible for independent third-party services outside
          our reasonable control.
        </p>
        <p>
          Your use of those providers may also be subject to their applicable
          terms and privacy practices.
        </p>

        <h2>17. Disclaimer of Warranties</h2>
        <p>
          To the maximum extent permitted by applicable law, Easy Poker Ledger
          is provided <strong>"as is"</strong> and{' '}
          <strong>"as available."</strong>
        </p>
        <p>We make no guarantee that:</p>
        <ul>
          <li>the Service will always be available;</li>
          <li>the Service will be free of errors;</li>
          <li>all calculations will always be accurate;</li>
          <li>data will never be lost;</li>
          <li>the Service will meet every user's requirements;</li>
          <li>
            use of the Service will improve poker results or profitability.
          </li>
        </ul>
        <p>
          Nothing in these Terms excludes warranties or consumer rights that
          cannot legally be excluded.
        </p>

        <h2>18. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by applicable law, the operator of
          Easy Poker Ledger will not be liable for indirect, incidental,
          special, consequential, exemplary, or punitive damages arising from or
          relating to use of the Service.
        </p>
        <p>This includes, where legally permitted:</p>
        <ul>
          <li>poker or gambling losses;</li>
          <li>lost profits;</li>
          <li>lost opportunities;</li>
          <li>lost or corrupted data;</li>
          <li>inability to access the Service;</li>
          <li>
            decisions based on statistics or information displayed by the
            Service.
          </li>
        </ul>
        <p>
          Where liability cannot legally be excluded, it will be limited only to
          the extent permitted by applicable law.
        </p>
        <p>
          Nothing in these Terms limits liability where such limitation is
          prohibited by law.
        </p>

        <h2>19. Account Suspension and Termination</h2>
        <p>
          You may stop using Easy Poker Ledger at any time and may permanently
          delete your account using the account deletion functionality provided
          by the Service.
        </p>
        <p>
          We may restrict or terminate access where reasonably necessary because
          of:
        </p>
        <ul>
          <li>material violation of these Terms;</li>
          <li>illegal activity;</li>
          <li>security threats;</li>
          <li>abuse of the Service;</li>
          <li>technical or legal requirements.</li>
        </ul>
        <p>
          Where reasonable and legally required, we will provide notice.
        </p>

        <h2>20. Changes to the Service</h2>
        <p>Easy Poker Ledger is under active development.</p>
        <p>We may:</p>
        <ul>
          <li>add features;</li>
          <li>remove features;</li>
          <li>modify functionality;</li>
          <li>change technical infrastructure;</li>
          <li>introduce paid features;</li>
          <li>discontinue parts of the Service.</li>
        </ul>
        <p>
          We will comply with applicable laws regarding existing purchases or
          consumer rights.
        </p>

        <h2>21. Changes to These Terms</h2>
        <p>We may update these Terms from time to time.</p>
        <p>The current version will display an Effective Date.</p>
        <p>
          Minor changes that do not materially affect users may become effective
          when posted.
        </p>
        <p>
          For material changes, we may provide additional notice and, where
          legally appropriate or required, request renewed acceptance before
          continued use.
        </p>

        <h2>22. Privacy</h2>
        <p>
          Use of Easy Poker Ledger is also governed by our{' '}
          <Link to="/settings/privacy">Privacy Policy</Link>.
        </p>
        <p>
          The Privacy Policy explains how personal and user information is
          collected, used, stored, and protected.
        </p>

        <h2>23. Governing Law and Mandatory Rights</h2>
        <p>
          These Terms are subject to applicable law and to any mandatory
          consumer rights that apply to you.
        </p>
        <p>
          Nothing in these Terms deprives a consumer of protections that cannot
          lawfully be waived.
        </p>
        <p>
          A more specific governing-law or jurisdiction provision may be
          introduced in a future version if the legal structure under which Easy
          Poker Ledger operates changes.
        </p>

        <h2>24. Severability</h2>
        <p>
          If any provision of these Terms is found unenforceable, the remaining
          provisions will remain in effect to the maximum extent permitted by
          law.
        </p>

        <h2>25. Entire Agreement</h2>
        <p>
          These Terms, together with the Privacy Policy and any additional terms
          presented for specific paid features, constitute the agreement
          governing your use of Easy Poker Ledger.
        </p>

        <h2>26. Contact</h2>
        <p>Questions about these Terms may be sent to:</p>
        <p>
          <strong>Easy Poker Ledger</strong>
          <br />
          Operator: <strong>{LEGAL_OPERATOR}</strong>
          <br />
          Email:{' '}
          <strong>
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>
          </strong>
        </p>
      </div>
    </section>
  )
}

export default TermsPage
