import { Link } from 'react-router-dom'
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_OPERATOR,
  PRIVACY_EFFECTIVE_DATE,
} from '../config/legal'
import './Settings.css'

/** Readable signed in or signed out: reachable from the signup form. */
function PrivacyPolicyPage() {
  return (
    <section>
      <h1 className="page-title">Privacy Policy</h1>

      <div className="detail-actions">
        <Link className="btn btn-secondary" to="/settings">
          Back
        </Link>
      </div>

      <div className="page-panel legal-document">
        <p className="legal-effective">
          <strong>Effective Date: {PRIVACY_EFFECTIVE_DATE}</strong>
        </p>

        <h2>1. Introduction</h2>
        <p>
          This Privacy Policy explains how <strong>Easy Poker Ledger</strong>{' '}
          ("Easy Poker Ledger", "the App", "we", "us", or "our") collects, uses,
          stores, and protects information when you use the Easy Poker Ledger
          website, Progressive Web App (PWA), mobile application, or related
          services.
        </p>
        <p>
          Easy Poker Ledger is operated by <strong>{LEGAL_OPERATOR}</strong>.
        </p>
        <p>
          By using Easy Poker Ledger, you acknowledge the practices described in
          this Privacy Policy.
        </p>
        <p>
          If you do not agree with this Privacy Policy, please do not use the
          App.
        </p>

        <h2>2. Information We Collect</h2>

        <h3>2.1 Account Information</h3>
        <p>
          When you create an Easy Poker Ledger account, we collect and process
          your email address.
        </p>
        <p>Your email address is used to:</p>
        <ul>
          <li>create and maintain your account;</li>
          <li>authenticate you;</li>
          <li>allow you to log in;</li>
          <li>recover or reset your password;</li>
          <li>provide account-related functionality.</li>
        </ul>
        <p>
          Passwords are handled through our authentication provider. Easy Poker
          Ledger does not intentionally store your password in readable form.
        </p>

        <h3>2.2 Poker Session Data</h3>
        <p>
          When you use the App, you may voluntarily enter information relating
          to poker sessions, including:
        </p>
        <ul>
          <li>session date;</li>
          <li>start and end time;</li>
          <li>poker location;</li>
          <li>currency;</li>
          <li>stakes;</li>
          <li>buy-ins and additional buy-ins;</li>
          <li>cash-out amounts;</li>
          <li>player names or identifiers;</li>
          <li>session notes;</li>
          <li>other information you choose to enter.</li>
        </ul>
        <p>
          This information is stored so that the App can provide session
          tracking, statistics, filtering, history, and related functionality.
        </p>

        <h3>2.3 Player Profiles and Notes</h3>
        <p>
          You may create personal player profiles containing information such
          as:
        </p>
        <ul>
          <li>player names, nicknames, or identifiers;</li>
          <li>descriptive tags;</li>
          <li>notes;</li>
          <li>other observations you voluntarily enter.</li>
        </ul>
        <p>
          These profiles and notes are private account data intended for your
          personal use.
        </p>
        <p>
          You are responsible for ensuring that any information you enter about
          other individuals is lawful and appropriate in your jurisdiction.
        </p>
        <p>
          We encourage users to avoid entering unnecessary sensitive personal
          information about other people.
        </p>

        <h3>2.4 Backup Data</h3>
        <p>
          Easy Poker Ledger allows you to export a backup containing your
          Sessions, Players, and Player Notes.
        </p>
        <p>
          Backup files are generated locally for your use and downloaded to a
          location controlled by you.
        </p>
        <p>
          Once a backup file has been downloaded, you are responsible for its
          storage, security, sharing, and deletion.
        </p>
        <p>
          When you import a backup, the selected file is read by the App and its
          supported contents are restored to your Easy Poker Ledger account. The
          backup file itself is not intended to be stored as a separate file on
          our servers.
        </p>

        <h3>2.5 Local Device Data</h3>
        <p>
          The App may store limited information locally on your device or
          browser, including:
        </p>
        <ul>
          <li>
            authentication/session information required to keep you signed in;
          </li>
          <li>PWA application files and static assets;</li>
          <li>limited application preferences or state;</li>
          <li>the timestamp of your most recent successful backup.</li>
        </ul>
        <p>
          This information is used to operate the App and improve reliability.
        </p>

        <h3>2.6 Technical Information</h3>
        <p>
          Our hosting, authentication, database, networking, or infrastructure
          providers may automatically process limited technical information
          required to operate and secure the Service.
        </p>
        <p>
          Depending on the provider, this may include information such as:
        </p>
        <ul>
          <li>IP address;</li>
          <li>browser and device information;</li>
          <li>request metadata;</li>
          <li>timestamps;</li>
          <li>security and diagnostic information;</li>
          <li>server or network logs.</li>
        </ul>
        <p>
          We do not currently use this information to create advertising
          profiles.
        </p>

        <h3>2.7 Web Analytics</h3>
        <p>
          We use Vercel Web Analytics to understand how Easy Poker Ledger is
          used and to improve the Service. This may include information such
          as pages viewed, referral source, country, device type, operating
          system, and browser.
        </p>
        <p>
          Vercel Web Analytics is designed to operate without using cookies to
          identify visitors, and we do not use it for cross-site advertising
          tracking. As described in Section 6, Vercel may separately process
          technical information, such as IP address and device/network
          information, as part of providing its hosting and infrastructure
          services.
        </p>
        <p>
          We do not use this information for advertising, and we do not sell
          it.
        </p>

        <h2>
          3. Information We Do Not Currently Collect for Advertising or
          Profiling
        </h2>
        <p>
          At the Effective Date of this Policy, Easy Poker Ledger does not
          intentionally:
        </p>
        <ul>
          <li>display third-party advertising;</li>
          <li>sell personal information;</li>
          <li>sell user-entered poker data;</li>
          <li>use user data for behavioral advertising;</li>
          <li>use third-party advertising trackers;</li>
          <li>
            use user-entered data to train artificial intelligence models;
          </li>
          <li>provide gambling or betting services;</li>
          <li>process deposits, wagers, or poker-game payments.</li>
        </ul>
        <p>
          If these practices change in the future, this Privacy Policy will be
          updated before or when the relevant functionality is introduced.
        </p>

        <h2>4. How We Use Information</h2>
        <p>
          We use information only as reasonably necessary to provide, maintain,
          secure, and improve Easy Poker Ledger.
        </p>
        <p>This includes:</p>
        <ul>
          <li>creating and authenticating accounts;</li>
          <li>maintaining login sessions;</li>
          <li>restoring account access;</li>
          <li>storing your poker sessions and notes;</li>
          <li>calculating statistics;</li>
          <li>displaying historical data;</li>
          <li>providing backup and restore functionality;</li>
          <li>maintaining service reliability;</li>
          <li>preventing abuse or unauthorized access;</li>
          <li>diagnosing technical problems;</li>
          <li>complying with applicable legal obligations.</li>
        </ul>
        <p>
          We do not use your private poker records for unrelated advertising
          purposes.
        </p>

        <h2>5. Legal Bases for Processing</h2>
        <p>
          Where applicable data protection law requires a legal basis for
          processing, we may process personal information because:
        </p>
        <ul>
          <li>processing is necessary to provide the Service you requested;</li>
          <li>
            processing is necessary for our legitimate interests in operating,
            securing, and improving the App;
          </li>
          <li>you have provided consent where consent is required;</li>
          <li>processing is necessary to comply with applicable law.</li>
        </ul>
        <p>
          The applicable legal basis may depend on your location and the
          specific processing activity.
        </p>

        <h2>6. Service Providers</h2>
        <p>
          We use third-party infrastructure providers to operate Easy Poker
          Ledger.
        </p>

        <h3>Supabase</h3>
        <p>Supabase provides services including:</p>
        <ul>
          <li>user authentication;</li>
          <li>database infrastructure;</li>
          <li>account/session management;</li>
          <li>related backend infrastructure.</li>
        </ul>
        <p>
          Information stored in Easy Poker Ledger may therefore be processed
          through Supabase systems as necessary to provide the Service.
        </p>

        <h3>Vercel</h3>
        <p>
          Vercel provides hosting, deployment, networking, and related
          infrastructure used to deliver the Easy Poker Ledger frontend,
          including Vercel Web Analytics (see Section 2.7).
        </p>
        <p>
          Vercel may process technical request and infrastructure information
          required to provide these services.
        </p>
        <p>
          We may change infrastructure providers in the future where reasonably
          necessary to operate the App.
        </p>

        <h2>7. Sharing of Information</h2>
        <p>We do not sell your personal information.</p>
        <p>We may disclose or make information available only:</p>
        <ul>
          <li>to service providers necessary to operate Easy Poker Ledger;</li>
          <li>when you explicitly direct us to do so;</li>
          <li>
            where required by applicable law, regulation, court order, or lawful
            government request;
          </li>
          <li>
            where reasonably necessary to protect the security, rights, or
            integrity of Easy Poker Ledger, its users, or others;
          </li>
          <li>
            in connection with a merger, acquisition, restructuring, sale, or
            transfer of the business or Service, subject to applicable law.
          </li>
        </ul>

        <h2>8. International Data Processing</h2>
        <p>
          Easy Poker Ledger uses cloud service providers whose infrastructure,
          personnel, or subprocessors may operate in multiple countries.
        </p>
        <p>
          As a result, information may be processed outside the country in which
          you live.
        </p>
        <p>
          Where required by applicable law, appropriate mechanisms will be used
          for international transfers of personal information.
        </p>

        <h2>9. Data Security</h2>
        <p>
          We use reasonable technical and organizational measures intended to
          protect account and user data.
        </p>
        <p>Current measures include, among other things:</p>
        <ul>
          <li>authenticated account access;</li>
          <li>access controls;</li>
          <li>user-specific database access rules;</li>
          <li>encrypted HTTPS connections;</li>
          <li>
            separation of user data through database security policies;
          </li>
          <li>established cloud infrastructure providers.</li>
        </ul>
        <p>
          However, no internet-based service or storage system can guarantee
          absolute security.
        </p>
        <p>
          You are responsible for keeping your account credentials and exported
          backup files secure.
        </p>

        <h2>10. Data Retention</h2>
        <p>
          We generally retain account information and user-created data while
          your Easy Poker Ledger account remains active or while reasonably
          necessary to provide the Service.
        </p>
        <p>
          We may retain limited information for longer where required by law,
          necessary to resolve disputes, enforce agreements, prevent fraud,
          maintain security, or satisfy legitimate legal obligations.
        </p>
        <p>
          Exported backup files stored on your own device are controlled by you
          and are not governed by our server-side deletion process.
        </p>

        <h2>11. Account and Data Deletion</h2>
        <p>
          You may permanently delete your Easy Poker Ledger account through the
          account deletion functionality available in the App.
        </p>
        <p>
          Deleting your account is intended to permanently remove
          account-associated data from our active systems, including your
          Sessions, Player profiles, Player Notes, and account authentication
          record, except where retention is legally required.
        </p>
        <p>
          We may require reasonable verification before processing deletion in
          order to prevent unauthorized account deletion.
        </p>
        <p>
          Deletion from active systems may not immediately remove information
          from temporary infrastructure backups or security logs. Such
          information may remain until the applicable backup or retention period
          expires and will not be restored for ordinary use.
        </p>
        <p>
          Account deletion is permanent. You should export a backup before
          deleting your account if you wish to retain a copy of your poker
          records.
        </p>

        <h2>12. Your Rights and Choices</h2>
        <p>
          Depending on where you live, you may have rights relating to your
          personal information, including rights to:
        </p>
        <ul>
          <li>access information we hold about you;</li>
          <li>request correction of inaccurate information;</li>
          <li>request deletion;</li>
          <li>request restriction of certain processing;</li>
          <li>object to certain processing;</li>
          <li>obtain a portable copy of certain information;</li>
          <li>withdraw consent where processing is based on consent;</li>
          <li>
            lodge a complaint with an applicable data protection authority.
          </li>
        </ul>
        <p>
          Easy Poker Ledger provides functionality that allows users to export
          supported account data in a portable backup format and to delete their
          account.
        </p>
        <p>
          To exercise a privacy right that cannot be completed directly in the
          App, contact us using the information below.
        </p>

        <h2>13. Information About Other People</h2>
        <p>
          Easy Poker Ledger allows you to enter player names, identifiers, tags,
          and notes.
        </p>
        <p>
          You should only enter information that you are legally permitted to
          collect and store.
        </p>
        <p>
          Do not use Easy Poker Ledger to store highly sensitive information
          about another person unless you have a lawful reason to do so.
        </p>
        <p>
          You remain responsible for the content you choose to enter into your
          account.
        </p>

        <h2>14. Children's Privacy</h2>
        <p>
          Easy Poker Ledger is not designed for children and is not intended to
          knowingly collect personal information from children below the minimum
          age required to use the Service under applicable law.
        </p>
        <p>
          If we learn that information has been collected from a child in
          circumstances where consent or other authorization was legally
          required and was not obtained, we will take reasonable steps to delete
          it.
        </p>

        <h2>15. Future Features</h2>
        <p>
          Easy Poker Ledger may introduce additional functionality in the
          future, including paid features.
        </p>
        <p>
          If a new feature materially changes how personal information is
          collected, used, stored, or shared, this Privacy Policy will be
          updated accordingly.
        </p>
        <p>
          For example, future features involving image attachments, analytics,
          payments, artificial intelligence, or additional cloud services may
          require additional disclosures.
        </p>

        <h2>16. Changes to This Privacy Policy</h2>
        <p>We may update this Privacy Policy to reflect:</p>
        <ul>
          <li>changes to Easy Poker Ledger;</li>
          <li>new features;</li>
          <li>changes to service providers;</li>
          <li>legal or regulatory requirements;</li>
          <li>changes to our data practices.</li>
        </ul>
        <p>The updated Policy will display a revised Effective Date.</p>
        <p>
          Where required by law, we will provide additional notice of material
          changes and obtain renewed acknowledgement or consent where required.
        </p>

        <h2>17. Contact</h2>
        <p>
          For questions, privacy requests, or concerns relating to this Privacy
          Policy, contact:
        </p>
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

export default PrivacyPolicyPage
